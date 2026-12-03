'use client';
import { useEffect, useRef } from 'react';
import './RoundBoard.css';

export type Standing = { id: string; nickname: string; score: number; place: number };

export function VoteCounter({ answered, total }: { answered: number; total: number }) {
  return <div className="vote-counter">
    <span role="status"><b>{answered} de {total}</b> responderam</span>
    <progress aria-label="Participação na rodada" max={total || 1} value={answered} />
  </div>;
}

type ChartProps = { choices: string[]; correct: number; votes: number[]; total: number; ownChoice?: number };

export function VoteChart({ choices, correct, votes, total, ownChoice }: ChartProps) {
  const chart = useRef<HTMLElement>(null);
  useEffect(() => {
    const answer = chart.current?.querySelector(ownChoice !== undefined && ownChoice !== correct ? '.vote-miss' : '.vote-hit');
    if (!answer) return;
    const bounds = answer.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) answer.scrollIntoView({block:'center',behavior:'instant'});
  }, [correct,ownChoice]);
  const answered = votes.reduce((sum, count) => sum + count, 0);
  const hits = votes[correct];
  return <section ref={chart} className="vote-chart" aria-label="Resultado da rodada">
    <h2>Como a turma respondeu</h2>
    <p>{answered ? 'Porcentagem de quem respondeu' : 'A rodada terminou sem votos.'}</p>
    <ul>{choices.map((choice, index) => {
      const share = answered ? Math.round(100 * votes[index] / answered) : 0;
      return <li key={index} className={index === correct ? 'vote-hit' : index === ownChoice ? 'vote-miss' : undefined}>
        <span className="vote-letter">{String.fromCharCode(65 + index)}</span>
        <div className="vote-choice"><span>{choice}</span>
          {index === correct && <small>✓ Correta</small>}{index === ownChoice && <small>{index === correct ? 'Sua resposta' : '✕ Sua resposta · Incorreta'}</small>}
        </div>
        <strong className="vote-share">{share}%</strong>
        <div className="vote-track" aria-hidden="true"><i style={{ width: share + '%' }} /></div>
      </li>;
    })}</ul>
    <div className="vote-totals"><span><b>{hits}</b> {hits === 1 ? 'acerto' : 'acertos'}</span><span><b>{answered - hits}</b> {answered - hits === 1 ? 'erro' : 'erros'}</span><span><b>{total - answered}</b> sem resposta</span></div>
  </section>;
}

export function Ranking({ entries, final, actorId }: { entries: Standing[]; final: boolean; actorId: string | null }) {
  return <section className="quiz-ranking" aria-label="Ranking da turma">
    <header><span className="rank-star" aria-hidden="true">✦</span><h2>{final ? 'Ranking final' : 'Ranking da turma'}</h2></header>
    {entries.length === 0 ? <p>Nenhum aluno participou.</p> : <>
      {entries[0].score === 0 && <p>Ninguém pontuou até agora.</p>}
      <ol className="rank-list" aria-label="Classificação completa">{entries.map(entry =>
        <li key={entry.id} value={entry.place} data-medal={entry.score > 0 && entry.place <= 3 ? entry.place : undefined}>
          <span className="rank-place" aria-label={`${entry.place}º lugar`}>{entry.place}º</span>
          <span className="rank-name">{entry.nickname}{entry.id === actorId && <small>Você</small>}</span>
          <strong className="rank-score">{entry.score} <small>pts</small></strong>
        </li>)}</ol>
    </>}
  </section>;
}
