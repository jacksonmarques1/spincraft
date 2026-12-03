'use client';
import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import './Resultados.css';

type Answer = { prompt:string; choice:string; correctChoice:string; correct:boolean; elapsedMs:number; basePoints:number; speedPoints:number; comboPoints:number; roundPoints:number };
type Participant = { nickname:string; answers:Answer[]; basePoints:number; bonusPoints:number; review:string[] };
type Report = { title:string; expiresAt:number; participants:Participant[] };

export default function ResultsPage() { return <Suspense fallback={<main className="page"><div className="notice">Carregando resultados…</div></main>}><ResultsContent/></Suspense>; }

function ResultsContent() {
  const { pin } = useParams<{pin:string}>();
  const [report,setReport] = useState<Report|null>(null);
  const [error,setError] = useState('');
  const [loading,setLoading] = useState(true);
  useEffect(() => { fetch(`/api/rooms/${pin}/report`, { cache:'no-store' }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); setReport(data); }).catch((issue) => setError(issue instanceof Error ? issue.message : 'Não foi possível carregar o relatório.')).finally(() => setLoading(false)); },[pin]);
  return <main className="page"><div className="page-head"><span className="eyebrow">Resultados reais</span><h1>{report?.title || 'Resultados da atividade'}</h1><p>Respostas registradas pelo servidor. Pontos básicos e bônus aparecem separados.</p></div>{loading && <div className="notice" role="status">Carregando resultados…</div>}{error && <div className="notice error" role="alert">{error}</div>}{report && <div className="stack"><div className="notice">Relatório de anfitrião convidado. Disponível até {new Date(report.expiresAt).toLocaleString('pt-BR')}.</div>{report.participants.length === 0 ? <div className="panel"><h2>Ninguém participou ainda</h2><p>Não há respostas para mostrar nesta atividade.</p></div> : <div className="results-list">{report.participants.map((person,index) => <section className="panel stack" key={index}><div className="row space-between"><h2>{person.nickname}</h2><span className="score">{person.basePoints + person.bonusPoints} pts</span></div><div className="row"><span className="status-pill">Básicos: {person.basePoints}</span><span className="status-pill">Bônus: {person.bonusPoints}</span><span className="status-pill">Respondidas: {person.answers.length}</span><span className="status-pill">Acertos: {person.answers.filter((answer) => answer.correct).length}</span><span className="status-pill">Erros: {person.answers.filter((answer) => !answer.correct).length}</span></div>{person.answers.length === 0 ? <p className="muted">Nenhuma resposta registrada.</p> : <div>{person.answers.map((answer,position) => <div className="report-answer" key={position}><strong>{answer.correct ? '✓ Acerto' : '✕ Erro'} · {answer.prompt}</strong><p>Resposta: {answer.choice} · Gabarito: {answer.correctChoice}</p><p className="muted">Tempo: {(answer.elapsedMs/1000).toFixed(1)} s · Básicos: {answer.basePoints} · Rapidez: {answer.speedPoints} · Combo: {answer.comboPoints} · Rodada bônus: {answer.roundPoints}</p></div>)}</div>}{person.review.length > 0 && <div className="notice warning"><strong>Questões para revisão</strong><ul>{person.review.map((item,position) => <li key={position}>{item}</li>)}</ul></div>}</section>)}</div>}<Link className="button secondary" href={`/sala/${pin}`}>Voltar à sala</Link></div>}</main>;
}
