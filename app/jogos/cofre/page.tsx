'use client';

import Link from 'next/link';
import { useState } from 'react';
import { clues, secretCode, tokens } from '@/features/games/puzzles';
import '../games.css';

const limit = 6;
function Token({ id }: { id: number }) {
  return <span className="vault-token" data-token={id} role="img" aria-label={tokens[id].name}>{tokens[id].mark}</span>;
}

export default function Vault() {
  const [secret, setSecret] = useState<number[]>([]);
  const [guess, setGuess] = useState<number[]>([]);
  const [history, setHistory] = useState<number[][]>([]);
  const last = history.at(-1);
  const won = !!last && clues(secret, last).exact === 3;
  const done = won || history.length === limit;
  function start() { setSecret(secretCode()); setGuess([]); setHistory([]); }
  function check() {
    if (guess.length !== 3 || done) return;
    setHistory([...history, guess]); setGuess([]);
  }
  return <main className="puzzle-page vault-game"><Link className="puzzle-back" href="/#modelos">← Atividades</Link>
    <h1>Cofre de símbolos</h1><p>Descubra a ordem de três símbolos diferentes. Cada palpite dá uma pista para o próximo.</p>
    <section className="puzzle-board" aria-label="Painel do cofre">
      {!secret.length ? <>
        <div className="vault-slots" aria-hidden="true">{[0,2,3].map(id => <span className="vault-slot" key={id}><Token id={id}/></span>)}</div>
        <h2>Um código, seis tentativas</h2><button className="puzzle-go" onClick={start}>Abrir desafio</button>
      </> : <>
        <div className="puzzle-meter"><b>{done ? 'Resultado' : `Tentativa ${history.length+1} de ${limit}`}</b><span>{done ? 'Código secreto' : 'Escolha 3 símbolos'}</span></div>
        <div className="vault-slots" aria-label={done ? 'Código secreto' : 'Seu palpite'}>{[0,1,2].map(i => {
          const value = done ? secret[i] : guess[i];
          return <span className="vault-slot" key={i}>{value !== undefined ? <Token id={value}/> : <span aria-label="Espaço vazio">·</span>}</span>;
        })}</div>
        {done ? <><h2>{won ? 'Cofre aberto!' : 'O código era esse'}</h2><button className="puzzle-go" onClick={start}>Novo código</button></> : <>
          <div className="vault-pad">{tokens.map((token,id) => <button key={id} aria-label={token.name} disabled={guess.includes(id) || guess.length === 3}
            onClick={() => setGuess([...guess,id])}><Token id={id}/></button>)}</div>
          <div className="vault-actions"><button className="puzzle-undo" disabled={!guess.length} onClick={() => setGuess(guess.slice(0,-1))}>Desfazer</button>
            <button className="puzzle-go" disabled={guess.length !== 3} onClick={check}>Testar código</button></div>
        </>}
        <div aria-live="polite">{last && !done && <p className="puzzle-feedback">Última pista · {clues(secret,last).exact} no lugar certo e {clues(secret,last).misplaced} fora de posição.</p>}</div>
      </>}
    </section>
    {history.length > 0 && <section className="vault-history"><h2>Seus palpites</h2><ol>{history.map((entry,i) => {
      const clue = clues(secret,entry);
      return <li key={i}><small>{i+1}º</small><div>{entry.map(id => <Token key={id} id={id}/>)}</div>
        <span><b>{clue.exact}</b> no lugar certo<br/><b>{clue.misplaced}</b> fora de posição</span></li>;
    })}</ol></section>}
  </main>;
}
