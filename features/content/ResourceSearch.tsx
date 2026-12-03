'use client';

import { useState, type FormEvent } from 'react';
import Image from 'next/image';
import type { QuestionDraft } from '@/features/quiz/QuestionEditor/QuestionEditor';
import './ResourceSearch.css';

const sources = [
  { id: 'open-library', name: 'Open Library', help: 'Livros e autores' },
  { id: 'openverse', name: 'Openverse', help: 'Imagens com licença de uso' },
  { id: 'ibge', name: 'IBGE', help: 'Notícias e pesquisas sobre o Brasil' },
  { id: 'nasa', name: 'NASA', help: 'Imagens de ciência e espaço. Busque em inglês.' },
];

type Resource = {
  id: string;
  title: string;
  description: string;
  url: string;
  image: string;
  attribution: string;
  licenseUrl: string;
};

export function ResourceSearch({ onUse, disabled }: { onUse: (question: QuestionDraft) => void; disabled: boolean }) {
  const [source, setSource] = useState(sources[0].id);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Resource[]>([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    setItems([]);
    setSearched(false);
    try {
      const response = await fetch('/api/resources?' + new URLSearchParams({ source, q: query }), { signal: AbortSignal.timeout(18000) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível buscar materiais.');
      setItems(data.resources);
      setSearched(true);
    } catch (issue) {
      setError(issue instanceof Error && issue.name === 'TimeoutError' ? 'A fonte demorou para responder. Tente buscar novamente.' : issue instanceof Error ? issue.message : 'Não foi possível buscar materiais.');
    } finally {
      setBusy(false);
    }
  }

  function addResource(item: Resource) {
    onUse({
      kind: 'multiple', prompt: '', choices: ['', '', '', ''], correct: 0,
      image: item.image, imageAlt: item.image ? item.title : '', approved: false,
      source: {
        name: sources.find((entry) => entry.id === source)!.name,
        id: item.id, attribution: item.attribution, url: item.url,
      },
    });
    setMessage('Material adicionado ao editor. Escreva a pergunta, as alternativas e marque o gabarito.');
  }

  return (
    <section className="panel stack">
      <div>
        <h2>Materiais de apoio</h2>
        <p className="muted">Busque uma referência para escrever sua pergunta.</p>
      </div>
      <form className="stack" onSubmit={search}>
        <label className="field">Buscar em
          <select value={source} disabled={busy} onChange={(event) => {
            setSource(event.target.value);
            setItems([]);
            setSearched(false);
            setMessage('');
            setError('');
          }}>
            {sources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <small>{sources.find((item) => item.id === source)?.help}</small>
        </label>
        <label className="field">Tema
          <input value={query} maxLength={120} required disabled={busy} onChange={(event) => setQuery(event.target.value)} placeholder={source === 'nasa' ? 'Ex.: earth, moon, mars' : 'Ex.: água, educação, floresta'}/>
        </label>
        <button className="button secondary" type="submit" disabled={busy || !query.trim()}>{busy ? 'Buscando materiais…' : 'Buscar materiais'}</button>
      </form>
      {error ? <p className="notice error" role="alert">{error}</p> : null}
      {message ? <p className="notice success" role="status">{message}</p> : null}
      {searched && !items.length ? <p role="status">Nenhum material encontrado. Tente outro tema.</p> : null}
      {disabled && items.length ? <p className="muted" role="status">O quiz aceita até 50 perguntas. Remova uma pergunta para adicionar este material, ou aguarde a criação da sala.</p> : null}
      <div className="resource-results" aria-busy={busy}>
        {items.map((item) => (
          <article key={item.id} className="resource-item">
            {item.image ? <Image unoptimized src={item.image} alt={item.title} width={360} height={180} className="resource-image"/> : null}
            <h3>{item.title}</h3>
            {item.description ? <p className="resource-description">{item.description}</p> : null}
            <small>{item.attribution}</small>
            <div className="row">
              <a href={item.url} target="_blank" rel="noreferrer">Ver fonte</a>
              {item.licenseUrl ? <a href={item.licenseUrl} target="_blank" rel="noreferrer">Ver licença</a> : null}
            </div>
            <button className="button ghost" type="button" disabled={disabled} onClick={() => addResource(item)}>Usar como base de pergunta</button>
          </article>
        ))}
      </div>
    </section>
  );
}
