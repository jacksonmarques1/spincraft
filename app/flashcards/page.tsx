'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSavedStudy } from '@/features/studies/useSavedStudy';
import { isFlashcardSnapshot } from '@/features/studies/snapshots';
import './flashcards.css';

type Deck = { title: string; cards: { front: string; back: string }[]; source?: string };
export default function Flashcards() {
  const [deck, setDeck] = useState<Deck>({ title: '', cards: [] });
  const [index, setIndex] = useState(0);
  const [back, setBack] = useState(false);
  const [inputMode, setInputMode] = useState<'topic' | 'notes' | 'gemini'>('notes');
  const [available, setAvailable] = useState(false);
  const [gemini, setGemini] = useState(false);
  useEffect(() => {
    fetch('/api/flashcards').then(r => r.json()).then(data => { setAvailable(data.quizgecko === true); setGemini(data.gemini === true); }).catch(() => {});
  }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const card = deck.cards[index];
  const saveMessage = useSavedStudy({
    kind: 'flashcards', title: deck.title || 'Meu baralho', hasContent: deck.cards.length > 0,
    data: { deck, index, back },
    restore(value) {
      if (!isFlashcardSnapshot(value)) return false;
      setDeck(value.deck); setIndex(value.index); setBack(value.back); return true;
    },
  });
  function move(next: number) { setIndex(next); setBack(false); }
  async function generate(form: FormData) {
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/flashcards', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: inputMode, topic: form.get('topic'), count: Number(form.get('count')) }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDeck(data); move(0);
    } catch (issue) { setError(issue instanceof TypeError ? 'Não foi possível conectar. Confira sua conexão e tente novamente.' : issue instanceof Error ? issue.message : 'Não foi possível gerar o baralho.'); }
    finally { setBusy(false); }
  }
  return <main className="page flashcards-page">
    <Link href="/meus-estudos">← Meus estudos</Link>
    <h1>Flashcards</h1>
    {saveMessage && <small role="status">{saveMessage}</small>}
    {card && <section className="panel stack" aria-label="Estudar cartões">
      <h2>{deck.title}</h2>
      {deck.source && <a href={deck.source} target="_blank" rel="noreferrer">Abrir flashcards e simulado na Quizgecko</a>}
      <button className="study-card" type="button" onClick={() => setBack(!back)}>
        <small>{back ? 'Resposta' : 'Pergunta'} · {index + 1} de {deck.cards.length}</small>
        <strong className="flashcard-text">{back ? card.back : card.front}</strong>
        <span>{back ? 'Ver pergunta' : 'Revelar resposta'} ↻</span>
      </button>
      <div className="row"><button className="button secondary" disabled={!index} onClick={() => move(index - 1)}>Anterior</button>
        <button className="button primary" onClick={() => move((index + 1) % deck.cards.length)}>{index + 1 === deck.cards.length ? 'Recomeçar' : 'Próximo cartão'}</button></div>
    </section>}
    <section className="panel stack"><h2>Gerar flashcards</h2>
      <form className="stack" onSubmit={event => { event.preventDefault(); void generate(new FormData(event.currentTarget)); }}>
        <label className="field">Usar<select value={inputMode} onChange={e => { setInputMode(e.target.value as 'topic' | 'notes' | 'gemini'); setError(''); }}>
          <option value="notes">Minhas anotações</option><option value="gemini" disabled={!gemini}>Gemini · assunto ou texto</option><option disabled={!available} value="topic">Gerar por assunto com Quizgecko</option>
        </select></label>
        {!gemini && <small>A geração com IA está indisponível no momento. Você pode estudar com suas anotações.</small>}
        <label className="field">{inputMode === 'gemini' ? 'Assunto ou anotações para enviar ao Gemini' : inputMode === 'topic' ? 'Qual assunto você quer estudar?' : 'Cole seu material de estudo'}<textarea key={inputMode} name="topic" required maxLength={inputMode === 'topic' ? 200 : inputMode === 'gemini' ? 20000 : 30000} /></label>
        <label className="field">Máximo de cartões<input type="number" name="count" min="1" max="30" defaultValue="5" required /></label>
        <button className="button primary" disabled={busy}>{busy ? 'Gerando cartões…' : 'Gerar baralho'}</button>
        {error && <p className="notice error" role="alert">{error}</p>}
      </form>
    </section>
    <section className="panel stack"><h2>Criar meus cartões</h2>
      <form className="stack" onSubmit={event => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = new FormData(form);
        const front = String(values.get('front')).trim(), answer = String(values.get('back')).trim();
        if (!front || !answer) return;
        const cards = deck.title === 'Meus cartões' ? [...deck.cards] : [];
        cards.push({ front, back: answer });
        setDeck({ title: 'Meus cartões', cards }); move(cards.length - 1); form.reset();
      }}>
        <label className="field">Pergunta<input required name="front" pattern=".*\S.*" /></label>
        <label className="field">Resposta<input required name="back" pattern=".*\S.*" /></label>
        <button className="button secondary" disabled={busy}>Adicionar ao meu baralho</button>
      </form>
    </section>
  </main>;
}
