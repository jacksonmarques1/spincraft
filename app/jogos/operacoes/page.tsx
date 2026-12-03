'use client';

import Link from 'next/link';
import { useState } from 'react';
import { mathDeck, signs, signNames, type Sign } from '@/features/games/puzzles';
import '../games.css';

export default function Operations() {
  const [deck, setDeck] = useState<ReturnType<typeof mathDeck>>([]);
  const [answers, setAnswers] = useState<Sign[]>([]);
  const [index, setIndex] = useState(0);
  const round = deck[index];
  const answer = answers[index];
  const hits = answers.filter((value, i) => value === deck[i].sign).length;
  const explanation = round && {
    '+': `Junte ${round.a} e ${round.b} para chegar a ${round.target}.`,
    '−': `Tire ${round.b} de ${round.a} e restam ${round.target}.`,
    '×': `${round.a} grupos de ${round.b} somam ${round.target}.`,
    '÷': `Distribua ${round.a} entre ${round.b} grupos iguais. Cada grupo recebe ${round.target}.`,
  }[round.sign];
  function start() { setDeck(mathDeck()); setAnswers([]); setIndex(0); }
  return <main className="puzzle-page math-game">
    <Link className="puzzle-back" href="/#modelos">← Atividades</Link>
    <h1>Oficina de sinais</h1>
    <p>Qual operação faz a conta fechar? Encaixe o sinal que falta.</p>
    <section className="puzzle-board" aria-label="Mesa de operações">
      {!round ? <>
        <div className="math-marquee" aria-hidden="true">{signs.map(s => <b key={s}>{s}</b>)}</div>
        <h2>{deck.length ? `${hits} de ${deck.length} acertos` : 'Quatro sinais, oito desafios'}</h2>
        {deck.length > 0 && hits < deck.length && <details className="puzzle-review"><summary>Rever as contas que errei</summary>
          <ul>{deck.map((q,i) => q.sign !== answers[i] && <li key={i}>{q.a} {q.sign} {q.b} = {q.target}</li>)}</ul></details>}
        <button className="puzzle-go" onClick={start}>{deck.length ? 'Jogar novamente' : 'Começar jogo'}</button>
      </> : <>
        <div className="puzzle-meter"><b>Rodada {index + 1} de {deck.length}</b><span>{hits} {hits === 1 ? 'acerto' : 'acertos'}</span></div>
        <div className="math-equation" key={index} aria-label={`${round.a}, ${answer ? round.sign : 'operação desconhecida'}, ${round.b}, igual a ${round.target}`}>
          {round.a} <b>{answer ? round.sign : '?'}</b> {round.b} = {round.target}
        </div>
        <div className="sign-pad">{signs.map(sign =>
          <button key={sign} type="button" disabled={!!answer} data-correct={!!answer && sign === round.sign}
            onClick={() => setAnswers([...answers, sign])}><strong>{sign}</strong><small>{signNames[sign]}</small></button>
        )}</div>
        <div aria-live="polite">{answer && <p className="puzzle-feedback"><b>{answer === round.sign ? 'Acertou!' : 'Veja como fica.'}</b> {explanation}</p>}</div>
        {answer && <button className="puzzle-go" onClick={() => setIndex(index+1)}>{index === deck.length-1 ? 'Ver resultado' : 'Próxima conta'}</button>}
      </>}
    </section>
  </main>;
}
