'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSavedStudy } from '@/features/studies/useSavedStudy';
import { isStudySnapshot } from '@/features/studies/snapshots';
import { choicesFor, prepare } from './material';
import '../flashcards/flashcards.css';

export default function Study() {
  const [text, setText] = useState('');
  const [items, setItems] = useState<ReturnType<typeof prepare>>([]);
  const [choices, setChoices] = useState<string[][]>([]);
  const [mode, setMode] = useState<'input' | 'cards' | 'exam'>('input');
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const [review, setReview] = useState<number[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [provider, setProvider] = useState('local');
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState('medio');
  const [questionStyle, setQuestionStyle] = useState('misto');
  const [configured, setConfigured] = useState(false);
  const [busy, setBusy] = useState(false);
  const [generatedFor, setGeneratedFor] = useState('');
  const [gemini, setGemini] = useState(false);
  useEffect(() => {
    fetch('/api/flashcards').then(r => r.json()).then(data => { setConfigured(data.quizgecko === true); setGemini(data.gemini === true); }).catch(() => {});
  }, []);
  const saveMessage = useSavedStudy({
    kind: 'study', title: text.trim().split('\n')[0].slice(0, 90) || 'Meu estudo',
    hasContent: Boolean(text.trim() || items.length),
    data: { questionCount, difficulty, questionStyle, text, provider, generatedFor, items, choices, mode, index, revealed, answers, review, order },
    restore(value) {
      if (!isStudySnapshot(value)) return false;
      setQuestionCount(value.questionCount ?? 5); setDifficulty(value.difficulty ?? 'medio'); setQuestionStyle(value.questionStyle ?? 'misto');
      setText(value.text); setProvider(value.provider); setGeneratedFor(value.generatedFor);
      setItems(value.items); setChoices(value.choices); setMode(value.mode); setIndex(value.index);
      setRevealed(value.revealed); setAnswers(value.answers); setReview(value.review); setOrder(value.order);
      return true;
    },
  });
  async function start(next: 'cards' | 'exam') {
    const input = text.trim();
    const signature = JSON.stringify(['context-v3', provider, input, questionCount, difficulty, questionStyle]);
    let parsed = items;
    let alternatives = choices;
    setError('');
    if (provider === 'local') {
      parsed = prepare(input);
      if (parsed.length < (next === 'exam' ? 2 : 1)) {
        setError('Cole suas anotações ou escreva termo: definição por linha. Para o simulado, inclua pelo menos dois conceitos.'); return;
      }
      alternatives = parsed.map((_, i) => choicesFor(parsed, i));
    } else if (signature !== generatedFor) {
      if (!input || (provider === 'quizgecko-text' && input.length < 400)) {
        setError(provider === 'gemini' ? 'Digite um assunto ou cole suas anotações.' : provider === 'topic' ? 'Digite o assunto que quer estudar.' : 'Cole pelo menos 400 caracteres do material.'); return;
      }
      setBusy(true);
      try {
        const response = await fetch('/api/flashcards', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: provider, topic: input, count: provider === 'gemini' ? questionCount : 5, difficulty, questionStyle }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        const cards: { front: string; back: string; choices: string[]; explanation?: string; hint?: string; questionType?: 'objetiva' | 'interpretativa' }[] = data.cards;
        parsed = cards.map(card => ({ prompt: card.front, term: card.back, explanation: card.explanation || '', source: '', hint: card.hint, questionType: card.questionType }));
        alternatives = cards.map(card => card.choices);
      } catch (issue) {
        setError(issue instanceof TypeError ? 'Não foi possível conectar. Confira sua conexão e tente novamente.' : issue instanceof Error ? issue.message : 'Não foi possível gerar a atividade.'); return;
      } finally { setBusy(false); }
    }
    setGeneratedFor(signature); setItems(parsed); setChoices(alternatives);
    setOrder(parsed.map((_, i) => i)); setMode(next); setIndex(0); setReview([]); setRevealed(false); setAnswers([]); setError('');
  }
  function repeat(ids: number[]) {
    setOrder(ids); setIndex(0); setRevealed(false); setReview([]); setMode('cards');
  }
  const current = order[index];
  const item = items[current];
  const answered = answers[index] !== undefined;
  const missed = order.filter((id, i) => answers[i] !== items[id].term);
  function answer(choice: string) {
    setAnswers(currentAnswers => currentAnswers.length > index ? currentAnswers : [...currentAnswers, choice]);
  }
  return <main className="page flashcards-page">
    <Link href="/meus-estudos">← Meus estudos</Link><h1>Estudar por conta própria</h1>
    {saveMessage && <small role="status">{saveMessage}</small>}
    {mode === 'input' ? <section className="panel stack">
      <label className="field">Como quer preparar a atividade?
        <select value={provider} disabled={busy} onChange={e => { setProvider(e.target.value); setError(''); }}>
          <option value="local">Usar minhas anotações neste aparelho</option>
          <option value="gemini" disabled={!gemini}>Gerar com Gemini por assunto ou texto</option>
          <option value="quizgecko-text" disabled={!configured}>Gerar com Quizgecko a partir de um texto</option>
          <option value="topic" disabled={!configured}>Gerar com Quizgecko a partir de um assunto</option>
        </select>
      </label>
      {!gemini && <small>A geração com IA está indisponível no momento. Você pode estudar com suas anotações.</small>}
      <label className="field">{provider === 'topic' ? 'Assunto' : 'Seu material de estudo'}
        <textarea rows={provider === 'topic' ? 2 : 8} disabled={busy} value={text} onChange={e => {setText(e.target.value); setError('');}} /></label>
      <p>{provider === 'gemini' ? 'Digite um assunto ou cole até 20.000 caracteres de anotações para enviar ao Gemini.' : provider === 'local' ? 'Use termo: definição por linha para revisar os conceitos que você escolher.' :
        provider === 'topic' ? 'Digite um assunto de até 200 caracteres. A Quizgecko será usada para gerar até cinco questões.' :
        'Cole de 400 a 20.000 caracteres. O texto será enviado à Quizgecko para gerar até cinco questões.'}</p>
      {provider === 'gemini' && <fieldset className="study-options" disabled={busy}>
        <legend>Prepare sua revisão</legend>
        <label className="field">Quantidade de questões<select value={questionCount} onChange={e => setQuestionCount(Number(e.target.value))}>
          <option value={3}>3 questões</option><option value={5}>5 questões</option><option value={10}>10 questões</option>
        </select></label>
        <label className="field">Dificuldade<select value={difficulty} onChange={e => setDifficulty(e.target.value)}>
          <option value="facil">Fácil</option><option value="medio">Média</option><option value="dificil">Difícil</option>
        </select></label>
        <label className="field">Tipo de questão<select value={questionStyle} onChange={e => setQuestionStyle(e.target.value)}>
          <option value="misto">Objetivas e interpretativas</option><option value="objetiva">Objetivas de aplicação</option><option value="interpretativa">Interpretativas</option>
        </select></label>
      </fieldset>}
      <div className="row"><button disabled={busy} className="button primary" onClick={() => start('cards')}>Revisar com flashcards</button><button disabled={busy} className="button primary" onClick={() => start('exam')}>Fazer simulado</button></div>
      {busy && <p role="status">Preparando a atividade…</p>}
      {error && <p className="notice error" role="alert">{error}</p>}
    </section> : <section className="panel stack">
      <button className="button secondary" onClick={() => setMode('input')}>← Voltar ao material</button>
      {mode === 'exam' && order.length > 0 && <div className="stack">
        <small>{Math.min(index + (answered ? 1 : 0), order.length)} de {order.length} respostas registradas</small>
        <progress className="study-progress" aria-label="Progresso do simulado" value={Math.min(index + (answered ? 1 : 0), order.length)} max={order.length} />
      </div>}
      {item ? <><small>{mode === 'cards' ? 'Cartão' : 'Questão'} {index + 1} de {order.length}</small>
        {mode === 'cards' ? <><button className="study-card" onClick={() => setRevealed(!revealed)}>
          <small>{revealed ? 'Resposta' : 'Pergunta'}</small><strong>{revealed ? item.term : item.prompt}</strong><span>{revealed ? 'Ver pergunta' : 'Revelar resposta'} ↻</span></button>
          {revealed && <div className="row">{['Já sei', 'Rever depois'].map((label, i) => <button key={label} className="button secondary" onClick={() => { if (i) setReview([...review, current]); setRevealed(false); setIndex(index + 1); }}>{label}</button>)}</div>}
        </> : <>
          {item.questionType && <small>{item.questionType === 'interpretativa' ? 'Interpretação de texto ou situação' : 'Aplicação de conceitos'}</small>}
          <h2 className="exam-prompt">{item.prompt}</h2>
          <div className="stack" role="group" aria-label="Alternativas">
            {choices[current].map((choice, choiceIndex) => {
              const correct = answered && choice === item.term;
              const wrong = answered && choice === answers[index] && choice !== item.term;
              return <button key={choice} disabled={answered} className={`exam-choice${correct ? ' correct' : ''}${wrong ? ' wrong' : ''}`}
                onClick={() => answer(choice)}>
                <span>{String.fromCharCode(65 + choiceIndex)}</span><span>{choice}</span>
                {correct && <strong>✓ Correta</strong>}{wrong && <strong>✕ Sua resposta</strong>}
              </button>;
            })}
          </div>
          {answered && <div className="exam-feedback stack" role="status" key={index}>
            <h3>{answers[index] === item.term ? 'Você acertou!' : 'Vamos entender esta resposta'}</h3>
            <p><strong>Resposta correta</strong> — {item.term}</p>
            <p>{item.explanation || item.source || 'A resposta indicada no material é ' + item.term + '.'}</p>
            <p><strong>Dica para a próxima</strong> — {item.hint || 'Leia novamente o trecho do seu material e identifique as palavras que relacionam a descrição ao conceito.'}</p>
            <button className="button primary" onClick={() => setIndex(index + 1)}>{index + 1 === order.length ? 'Ver resultado' : 'Próxima pergunta'}</button>
          </div>}
        </>}
      </> : <><h2>{mode === 'exam' ? 'Resultado do simulado' : 'Revisão concluída'}</h2>
        {mode === 'exam' ? <><strong>{order.length - missed.length} de {order.length} acertos</strong>
          {missed.length > 0 && <button className="button primary" onClick={() => repeat(missed)}>Revisar os erros com flashcards</button>}
          {order.map((id,i) => <article className="panel stack" key={id}><h3>{i + 1}. {items[id].prompt}</h3><p>Sua resposta: {answers[i]}</p><strong>Gabarito: {items[id].term}</strong>{items[id].explanation && <p>{items[id].explanation}</p>}{items[id].hint && <p><strong>Dica</strong> — {items[id].hint}</p>}<>{items[id].source && <><p>{items[id].source.includes(':') ? <>O material define <strong>{items[id].term}</strong> assim: {items[id].explanation}</> : <>A palavra que completa a frase original é <strong>{items[id].term}</strong>.</>}</p><blockquote>{items[id].source}</blockquote></>}</></article>)}
        </> : <><p>{order.length - review.length} de {order.length} cartões marcados como “Já sei”.</p>{review.length > 0 && <button className="button primary" onClick={() => repeat(review)}>Rever cartões marcados ({review.length})</button>}</>}
      </>}
    </section>}
  </main>;
}
