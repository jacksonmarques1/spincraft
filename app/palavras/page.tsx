'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import './Palavras.css';

const deck = ['bússola', 'abacaxi', 'girassol', 'foguete', 'pipoca', 'camaleão', 'vulcão', 'violão', 'abelha', 'cachoeira', 'farol', 'tambor', 'pinguim', 'martelo', 'bicicleta', 'castelo', 'oceano', 'tesoura'];
const rounds = 4;
const maxGuesses = 3;
type Stage = 'ready' | 'clue' | 'guess' | 'result' | 'finished';

function comparable(word: string) {
  return word.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
}

function isWord(value: string) {
  return /^\p{L}+(?:-\p{L}+)*$/u.test(value.trim().normalize('NFC'));
}

export default function WordGame() {
  const [stage, setStage] = useState<Stage>('ready');
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [used, setUsed] = useState<string[]>([]);
  const [secret, setSecret] = useState('');
  const [custom, setCustom] = useState(false);
  const [hint, setHint] = useState('');
  const [guess, setGuess] = useState('');
  const [attempts, setAttempts] = useState<string[]>([]);
  const [won, setWon] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const giver = round % 2 ? 1 : 2;
  const solver = 3 - giver;

  useEffect(() => {
    if (stage !== 'ready' || round > 1) heading.current?.focus();
  }, [stage, round]);

  function prepare(chooseWord: boolean) {
    const available = deck.filter(word => !used.includes(comparable(word)));
    setSecret(chooseWord ? '' : available[Math.floor(Math.random() * available.length)]);
    setCustom(chooseWord);
    setHint('');
    setGuess('');
    setAttempts([]);
    setError('');
    setWon(false);
    setStage('clue');
  }

  function pass(event: FormEvent) {
    event.preventDefault();
    if (!isWord(secret) || !isWord(hint)) {
      setError('Use uma única palavra em cada campo.'); return;
    }
    if (comparable(secret) === comparable(hint)) {
      setError('Escolha uma pista diferente da palavra secreta.'); return;
    }
    if (used.includes(comparable(secret))) {
      setError('Essa palavra já saiu nesta partida. Escolha outra.'); return;
    }
    setUsed([...used, comparable(secret)]);
    setHint(hint.trim());
    setError('');
    setStage('guess');
  }

  function check(event: FormEvent) {
    event.preventDefault();
    const answer = guess.trim();
    if (!isWord(answer)) { setError('Digite uma palavra para dar seu palpite.'); return; }
    if (attempts.some(previous => comparable(previous) === comparable(answer))) {
      setError('Você já tentou essa palavra. Experimente outra.'); return;
    }
    const correct = comparable(answer) === comparable(secret);
    setAttempts([...attempts, answer]);
    setGuess('');
    setError('');
    if (correct || attempts.length + 1 === maxGuesses) {
      setWon(correct);
      if (correct) setScore(score + 1);
      setStage('result');
    }
  }

  function next() {
    if (round === rounds) { setStage('finished'); return; }
    setRound(round + 1);
    setStage('ready');
  }

  const titles = {
    ready: round === 1 ? 'Giro das palavras' : 'Hora de trocar os papéis',
    clue: 'Prepare sua pista', guess: 'Qual é a palavra secreta?',
    result: won ? 'Vocês acertaram!' : 'Fim das tentativas', finished: 'Partida concluída',
  };

  return <main className="word-game">
    <div className={stage === 'ready' ? 'word-sheet word-cover' : 'word-sheet'}>
      <div className="word-meta">
        <Link className="word-back" href="/#modelos"><span aria-hidden="true">←</span> Voltar aos modelos</Link>
        <div className="word-stats">
          <div className="word-progress"><span className="round-ticks" aria-hidden="true">{Array.from({ length: rounds }, (_, i) => <i key={i} className={i < round ? 'filled' : undefined} />)}</span>Rodada {round} de {rounds}</div>
          <span>{score} {score === 1 ? 'acerto' : 'acertos'}</span>
        </div>
      </div>
      <section className="word-turn" key={stage}>
        <h1 tabIndex={-1} ref={heading}>{titles[stage]}</h1>
        {stage === 'ready' && <>
          {round === 1 && <p>Uma pessoa dá uma pista. A outra tem três palpites para descobrir a palavra secreta.</p>}
          <p className="word-handoff"><strong>Pessoa {giver}, pegue o aparelho.</strong> Só você vê a próxima palavra.</p>
          <div className="word-actions"><button className="button primary" onClick={() => prepare(false)}>Sortear palavra</button>
            <button className="button secondary" onClick={() => prepare(true)}>Escolher minha palavra</button></div>
        </>}
        {stage === 'clue' && <form onSubmit={pass}>
          <p>Pessoa {giver}, pense em algo que lembre o segredo. Se a palavra fosse <b>chuva</b>, a pista poderia ser <b>nuvem</b>.</p>
          {custom ? <label className="field">Sua palavra secreta<input required maxLength={48} value={secret} autoComplete="off" onChange={e => setSecret(e.target.value)} /></label>
            : <div className="word-slip"><small>Sua palavra secreta</small><strong>{secret}</strong></div>}
          <label className="field">Pista para a pessoa {solver}<input required maxLength={48} value={hint} autoComplete="off" onChange={e => setHint(e.target.value)} /></label>
          {error && <p role="alert">{error}</p>}
          <div className="word-actions">
            <button className="button primary">Esconder segredo e passar o aparelho</button>
            <button type="button" className="button secondary" onClick={() => setStage('ready')}>Voltar à escolha da palavra</button>
          </div>
        </form>}
        {stage === 'guess' && <form onSubmit={check}>
          <p>Pessoa {solver}, leia a pista e dê seu palpite.</p>
          <div className="word-slip"><small>Sua pista</small><strong>{hint}</strong></div>
          <label className="field">Palpite {attempts.length + 1} de {maxGuesses}<input required maxLength={48} value={guess} autoComplete="off" onChange={e => setGuess(e.target.value)} /></label>
          <div aria-live="polite">{attempts.length > 0 && <p>Ainda não! Você já tentou {attempts.join(', ')}.</p>}</div>
          {error && <p role="alert">{error}</p>}
          <button className="button primary">Conferir palpite</button>
        </form>}
        {stage === 'result' && <>
          <div className="word-slip"><small>A palavra secreta era</small><strong>{secret.trim()}</strong></div>
          <p>A pista foi <b>{hint}</b>. {won ? 'Um ponto para a dupla.' : 'A dupla não pontuou nesta rodada.'}</p>
          <button className="button primary" onClick={next}>{round === rounds ? 'Ver resultado da partida' : 'Trocar de vez'}</button>
        </>}
        {stage === 'finished' && <>
          <p>A dupla descobriu <strong>{score} de {rounds} palavras</strong>.</p>
          <button className="button primary" onClick={() => { setScore(0); setRound(1); setUsed([]); setStage('ready'); }}>Jogar novamente</button>
        </>}
      </section>
      {stage === 'ready' && <div className="letter-board" aria-hidden="true">
        <div className="letter-orbit"><i className="letter-tile tile-a">A</i><i className="letter-tile tile-o">O</i><i className="letter-tile tile-secret">?</i><i className="letter-tile tile-z">Z</i></div>
      </div>}
    </div>
  </main>;
}
