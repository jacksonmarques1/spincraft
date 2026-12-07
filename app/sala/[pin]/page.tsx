'use client';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Script from 'next/script';
import { useParams } from 'next/navigation';
import { PrizeWheel as Wheel, type WheelOption } from '@/features/wheel/PrizeWheel/PrizeWheel';
import { HostQuestion } from './HostQuestion';
import { JoinQr } from './JoinQr';
import { ClassDraw } from './ClassDraw';
import { DrawStage, QuestionStage } from './QuestionStage';
import { Ranking, VoteChart, VoteCounter, type Standing } from './RoundBoard';
import './Sala.css';

type Question = { id: string; prompt: string; kind: string; choices: string[]; correct?: number; image: string; imageAlt: string; source?: { name: string; attribution: string; url: string; generated?: boolean } };
type State = { realtime?: 'websocket'; answered:number; roundSize:number; votes:number[]|null; ranking:Standing[]|null; actorId:string|null; studentWheel:boolean; joinUrl:string|null; pin:string; title:string; mode:string; phase:string; role:'host'|'player'; participants:{id:string;nickname:string}[]; options:WheelOption[]; question:Question|null; topic:string|null; currentResult:string|null; currentResultLabel:string|null; openedAt:number|null; deadline:number|null; revealed:boolean; bonusRound:boolean; usedCount:number; totalCount:number; settings:{duration:number;combo:boolean;bonusRound:boolean}; mine:{choice:number;elapsed_ms:number;correct:number|null;base_points:number;speed_points:number;combo_points:number;round_points:number}|null; expiresAt:number|null; updatedAt:number };
type Socket = { on:(event:string, callback:()=>void)=>void; emit:(event:string,pin:string,callback:(result:{ok:boolean})=>void)=>void; disconnect:()=>void };
declare global { interface Window { io?: () => Socket } }

export default function RoomPage() { return <Suspense fallback={<main className="page"><div className="notice">Carregando sala…</div></main>}><RoomContent/></Suspense>; }

function RoomContent() {
  const { pin } = useParams<{ pin:string }>();
  const [state, setState] = useState<State|null>(null);
  const [selected, setSelected] = useState<number|null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [socketReady, setSocketReady] = useState(false);
  const [now, setNow] = useState(0);
  const [animated, setAnimated] = useState(true);
  const cloudConnected = useRef(false);
  const usesWebSocket = state?.realtime === 'websocket';
  const roomEnded = state?.phase === 'ended';
  const dialog = useRef<HTMLDialogElement>(null);
  const questionId = useRef<string|null>(null);
  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/rooms/${pin}`, { cache:'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível carregar a sala.');
      if (questionId.current !== data.question?.id) { questionId.current = data.question?.id || null; setSelected(null); }
      setState(data); setOffline(false); setError('');
    } catch (issue) { setOffline(true); setError(issue instanceof Error ? issue.message : 'Sem conexão com a sala.'); }
    finally { setLoading(false); }
  }, [pin]);
  useEffect(() => {
    const first = setTimeout(() => void refresh(), 0);
    const clock = setInterval(() => setNow(Date.now()), 500);
    return () => { clearTimeout(first); clearInterval(clock); };
  }, [refresh]);
  useEffect(() => {
    if (roomEnded) return;
    const poll = setInterval(() => {
      if (!cloudConnected.current) void refresh();
    }, usesWebSocket ? 8000 : 3000);
    return () => clearInterval(poll);
  }, [refresh, roomEnded, usesWebSocket]);
  useEffect(() => {
    if (!usesWebSocket || roomEnded) return;
    let socket: WebSocket;
    let retry: ReturnType<typeof setTimeout>;
    let active = true;
    function connect() {
      const url = new URL(`/api/rooms/${pin}/events`, location.href);
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
      socket = new WebSocket(url);
      socket.addEventListener('open', () => {
        cloudConnected.current = true;
        void refresh();
      });
      socket.addEventListener('message', () => void refresh());
      socket.addEventListener('close', () => {
        if (!active) return;
        cloudConnected.current = false;
        retry = setTimeout(connect, 2000);
      });
    }
    connect();
    return () => {
      active = false;
      cloudConnected.current = false;
      clearTimeout(retry);
      socket.close();
    };
  }, [pin, refresh, roomEnded, usesWebSocket]);
  useEffect(() => { if (!socketReady || !window.io) return; const socket = window.io(); socket.on('connect', () => { setOffline(false); socket.emit('room:join', pin, () => void refresh()); }); socket.on('room:changed', () => void refresh()); socket.on('disconnect', () => setOffline(true)); return () => socket.disconnect(); }, [socketReady,pin,refresh]);
  async function run(action:string, extra:Record<string,unknown>={}) {
    setBusy(true); setError('');
    try {
      const response = await fetch(`/api/rooms/${pin}`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action,...extra}) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'A ação não foi concluída.');
      await refresh();
    } catch (issue) { setError(issue instanceof Error ? issue.message : 'A ação não foi concluída.'); }
    finally { setBusy(false); }
  }
  if (loading) return <main className="page"><div className="notice" role="status">Carregando sala…</div></main>;
  if (!state) return <main className="page"><div className="notice error" role="alert">{error || 'Sala indisponível.'}</div><p><Link className="button secondary" href={`/entrar?pin=${pin}`}>Entrar com PIN</Link></p><button className="button ghost" onClick={() => void refresh()}>Tentar novamente</button></main>;
  const host = state.role === 'host';
  const remaining = state.deadline ? now ? Math.max(0, Math.ceil((state.deadline-now)/1000)) : state.settings.duration : 0;
  const result = state.options.find((option) => option.id === state.currentResult);
  const question = state.question;
  const wheelQuiz = state.mode === 'wheel-quiz';
  const showEntryInfo = state.mode === 'wheel' ? state.phase !== 'ended' : state.phase === 'lobby';
  const presenting = host && state.phase === 'question' && !!question;
  const illustration = question?.image && <><button className="icon-button" onClick={() => dialog.current?.showModal()} aria-label="Ampliar imagem da pergunta"><Image unoptimized width={800} height={500} className="question-image" src={question.image} alt={question.imageAlt}/><span>Ampliar imagem</span></button><dialog className="image-dialog" ref={dialog} aria-label="Imagem ampliada da pergunta"><div className="row space-between"><strong>Imagem da pergunta</strong><button className="icon-button" onClick={() => dialog.current?.close()}>Fechar</button></div><Image unoptimized width={1000} height={750} src={question.image} alt={question.imageAlt}/></dialog></>;
  const roundResult = question && (state.ranking ? <Ranking entries={state.ranking} final={false} actorId={state.actorId} />
        : state.votes && question.correct !== undefined ? <VoteChart key={question.id} choices={question.choices} correct={question.correct} votes={state.votes} total={state.roundSize} ownChoice={state.mine?.choice} /> : null);
  const rankingAction = question && host && state.revealed && <button className="button secondary" disabled={busy}
      onClick={() => void run(state.ranking ? 'hide-ranking' : 'show-ranking', {questionId: question.id})}>
      {state.ranking ? 'Voltar ao gráfico' : 'Mostrar ranking'}
    </button>;
  const roundAction = !state.revealed
      ? <button type="button" className="button primary" disabled={busy} onClick={() => void run('reveal', {questionId: question?.id})}>Mostrar gabarito</button>
      : state.usedCount < state.totalCount
        ? <button className="button primary" disabled={busy} onClick={() => void run(wheelQuiz ? 'draw-topic' : 'next')}>
            {wheelQuiz ? 'Sortear próximo tema' : 'Próxima pergunta'}
          </button>
        : <span className="host-round-complete" role="status">Última pergunta · Gabarito liberado</span>;
  const roomContents = <><div className="room-top"><div className="page-head" style={{marginBottom:0}}><span className="eyebrow">{host ? 'Você conduz esta sala' : 'Você participa desta sala'}</span><h1>{state.title}</h1><p>{state.mode === 'wheel' ? (state.studentWheel ? 'Participação com PIN' : 'Roleta livre') : state.mode === 'quiz' ? 'Quiz em sequência' : 'Roleta de temas'} · {state.participants.length} participante(s)</p></div><div className="pin-badge" aria-label={`PIN da sala: ${pin}`}>{pin}</div></div>
    <div className="stack">
      {!wheelQuiz && !state.studentWheel && <div className="row space-between"><span className={`status-pill ${state.phase === 'ended' ? 'end' : state.phase === 'question' ? 'live' : ''}`}>{state.phase === 'lobby' ? 'Aguardando início' : state.phase === 'question' ? state.revealed ? 'Rodada encerrada' : 'Pergunta em andamento' : state.phase === 'result' ? 'Resultado confirmado' : 'Atividade encerrada'}</span>{state.mode === 'quiz' && <span className="muted">Perguntas usadas: {state.usedCount}/{state.totalCount}</span>}</div>}
      <div className={wheelQuiz ? "two-col wheel-room" : "two-col"}><section className="panel stack">{state.studentWheel ? <ClassDraw pin={pin} joinUrl={state.joinUrl} host={host} count={state.participants.length}
        options={state.options} result={state.currentResult} winner={state.currentResultLabel} openedAt={state.openedAt}
        now={now} busy={busy} ended={state.phase === 'ended'} onSpin={() => void run('spin')} /> : state.mode === 'wheel' ? <>{host ? <><h2>Roleta do anfitrião</h2><Wheel options={state.options} result={state.currentResult} stamp={state.updatedAt}/>{state.currentResult && <div className="notice success" role="status">Resultado confirmado: <strong>{result?.label}</strong></div>}{state.phase !== 'ended' && <button className="button primary" disabled={busy} onClick={() => void run('spin')}>{busy ? 'Sorteando…' : 'Girar roleta'}</button>}</> : <><h2>Acompanhe o sorteio</h2><p>A roleta fica no dispositivo do anfitrião. O resultado confirmado aparece aqui.</p>{state.currentResultLabel ? <div className="notice success" role="status"><strong>{state.currentResultLabel}</strong></div> : <div className="notice">Aguardando o primeiro sorteio.</div>}</>}</> : wheelQuiz && state.phase !== 'ended' && !question ? (
        <DrawStage key={state.openedAt ?? 'lobby'} options={state.options} result={state.currentResult}
          startedAt={state.openedAt} now={now} host={host} disabled={busy}
          onSpin={() => void run('draw-topic')} onOpen={() => void run('next')} />
      ) : state.phase === 'ended' && state.ranking ? <Ranking final entries={state.ranking} actorId={state.actorId} /> : question ? <>{wheelQuiz ? <QuestionStage round={state.usedCount} total={state.totalCount} prompt={question.prompt} topic={state.topic} bonus={state.bonusRound} /> : <><div className="row space-between"><h2>Pergunta {state.usedCount}</h2>{state.bonusRound && <span className="status-pill live">Rodada bônus · +50</span>}</div><h3>{question.prompt}</h3></>}{illustration}{question.source && <div className="question-meta">{question.source.generated ? 'Rascunho de IA revisado' : `Fonte: ${question.source.name}`} · {question.source.attribution}</div>}{wheelQuiz ? <div className="round-clock">
        <span>{state.revealed ? 'Resposta correta' : remaining > 0 ? `${remaining} s para responder` : 'Tempo encerrado'}</span>
        {!state.revealed && <progress aria-label="Tempo restante para responder" max={state.settings.duration} value={remaining} />}
      </div> : <p className="muted">{state.revealed ? 'Gabarito liberado' : remaining > 0 ? `${remaining} segundos para responder` : 'Tempo encerrado. Aguardando o gabarito.'}</p>}{wheelQuiz && host && !state.revealed && state.phase !== 'ended' && <p className="muted">Os alunos escolhem uma alternativa nos próprios aparelhos.</p>}{host && !state.revealed && <VoteCounter answered={state.answered} total={state.roundSize} />}
      {roundResult || <div className="answer-grid">{question.choices.map((choice,index) => <button className={`answer ${selected === index || state.mine?.choice === index ? 'selected' : ''} ${state.revealed && question.correct === index ? 'correct' : ''} ${state.revealed && state.mine?.choice === index && state.mine.correct === 0 ? 'wrong' : ''}`} key={index} type="button" disabled={host || !!state.mine || state.revealed || remaining === 0 || busy || state.phase === 'ended'} onClick={() => setSelected(index)}><span className="answer-letter">{String.fromCharCode(65+index)}</span>{choice}{wheelQuiz && state.revealed && question.correct === index && <strong className="correct-tag">✓ Correta</strong>}</button>)}</div>}{!host && !state.mine && !state.revealed && state.phase !== 'ended' && <button className="button primary" disabled={selected === null || remaining === 0 || busy} onClick={() => void run('answer', {choice:selected})}>{busy ? 'Registrando…' : 'Confirmar resposta'}</button>}{state.mine && <div className={`notice ${state.revealed ? state.mine.correct ? 'success' : 'error' : ''}`} role="status">{state.revealed ? state.mine.correct ? `Acertou! ${state.mine.base_points} pontos pelo acerto + ${state.mine.speed_points} pela rapidez.${state.mine.combo_points + state.mine.round_points ? " Bônus extra: " + (state.mine.combo_points + state.mine.round_points) + " pts." : ""}` : 'Resposta incorreta.' : 'Resposta registrada. Aguarde o gabarito.'}</div>}</> : <><h2>{state.phase === 'ended' ? 'Atividade concluída' : wheelQuiz ? 'Aguarde o giro da roleta' : 'Tudo pronto para começar'}</h2>{state.phase !== 'ended' && <p>{wheelQuiz ? (host ? 'Peça à turma que entre com o PIN acima. Quando todos estiverem na sala, sorteie a primeira pergunta.' : 'Quando a roleta escolher uma pergunta, marque uma alternativa e toque em “Confirmar resposta”.') : (host ? 'Compartilhe o PIN e inicie quando a turma estiver pronta.' : 'Aguarde o anfitrião iniciar a primeira pergunta.')}</p>}{host && state.phase !== 'ended' && <button className="button primary" disabled={busy} onClick={() => void run('next')}>{state.mode === 'wheel-quiz' ? 'Sortear primeira pergunta' : 'Iniciar quiz'}</button>}</>}
      {state.phase === 'ended' && <Link className="button secondary" href={`/resultados/${pin}`}>Ver resultados</Link>}{host && !wheelQuiz && state.phase !== 'ended' && <button className="button danger" disabled={busy} onClick={() => void run('end')}>Encerrar atividade</button>}</section><aside className="panel"><h2>Na sala</h2>{host && showEntryInfo && <div className="roster-invite">
        <strong>Convide os alunos</strong>
        {state.joinUrl && <JoinQr url={state.joinUrl} pin={pin} />}
        {state.joinUrl ? <><span>Aponte a câmera para o código ou abra o link de entrada.</span><a href={state.joinUrl}>{state.joinUrl}</a></> : <span>Abra o Spincraft no celular e use o PIN {pin}.</span>}
      </div>}{state.participants.length ? <ul className="people">{state.participants.map((person) => <li key={person.id}>{person.nickname}</li>)}</ul> : <p className="muted">Ninguém entrou ainda.{showEntryInfo && ' Compartilhe o PIN.'}</p>}{wheelQuiz && host && state.phase !== 'ended' && (!question || (state.revealed && state.usedCount < state.totalCount)) && <button className="button secondary" disabled={busy} onClick={() => void run('end')}>Encerrar atividade</button>}{showEntryInfo && <div className="notice">O PIN serve para entrar. Apenas a sessão do criador controla a atividade.</div>}{state.phase === 'ended' && state.expiresAt && <p className="muted">Relatório disponível até {new Date(state.expiresAt).toLocaleDateString('pt-BR')}.</p>}</aside></div>
    </div></>;
  return <main className={presenting ? 'host-question-page' : 'page'}>
    {!usesWebSocket && <Script src="/socket.io/socket.io.js" strategy="afterInteractive" onLoad={() => setSocketReady(true)}/>}
    {offline && <div className="notice warning" role="status">Conexão instável. Tentando recuperar a sala…</div>}{error && <div className="notice error" role="alert">{error}</div>}
    {presenting && question ? <HostQuestion key={question.id} number={state.usedCount} total={state.totalCount}
      prompt={question.prompt} illustration={illustration} choices={question.choices} result={roundResult}
      ranking={!!state.ranking} revealed={state.revealed} remaining={remaining} animated={animated} onAnimationChange={setAnimated} roundAction={roundAction}>
      <p className="drawer-caption">{state.title} · PIN <b>{pin}</b></p>
      {state.topic && <p>Tema · {state.topic}</p>}
      <p>{state.revealed ? 'Gabarito liberado' : remaining ? `${remaining} segundos para responder` : 'Tempo encerrado'}{state.bonusRound && ' · Rodada bônus'}</p>
      <VoteCounter answered={state.answered} total={state.roundSize}/>
      <div className="drawer-actions">{rankingAction}
        <button className="button danger" disabled={busy || !state.revealed} onClick={() => void run('end')}>Encerrar atividade</button>
      </div>
      <details><summary>Na sala ({state.participants.length})</summary>{state.participants.length
        ? <ul className="people">{state.participants.map(person=><li key={person.id}>{person.nickname}</li>)}</ul> : <p>Ninguém entrou ainda.</p>}</details>
      <details><summary>Detalhes da rodada</summary><p>{state.settings.duration} s por pergunta · Bônus de sequência {state.settings.combo ? 'ativado' : 'desativado'} · Rodadas bônus {state.settings.bonusRound ? 'ativadas' : 'desativadas'}</p>
        {question.source && <p>{question.source.name} · {question.source.attribution}</p>}</details>
      <Link className="drawer-home" href="/">Voltar ao início</Link>
    </HostQuestion> : roomContents}
  </main>;
}
