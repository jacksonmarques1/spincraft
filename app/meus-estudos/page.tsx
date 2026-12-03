'use client';

import Link from 'next/link';
import { useEffect, useEffectEvent, useState } from 'react';
import { listStudies, type SavedStudy } from '@/features/studies/storage';
import { isStudySnapshot, isFlashcardSnapshot } from '@/features/studies/snapshots';
import '../flashcards/flashcards.css';

function progress(data: unknown) {
  if (isFlashcardSnapshot(data)) return 'Cartão ' + (data.index + 1) + ' de ' + data.deck.cards.length;
  if (!isStudySnapshot(data) || data.mode === 'input') return 'Material pronto para estudar';
  if (data.index < data.order.length) return (data.mode === 'exam' ? 'Questão ' : 'Cartão ') + (data.index + 1) + ' de ' + data.order.length;
  if (data.mode === 'exam') return data.order.filter((id, i) => data.answers[i] === data.items[id].term).length + ' de ' + data.order.length + ' acertos';
  return 'Revisão concluída';
}

export default function MyStudies() {
  const [studies, setStudies] = useState<(SavedStudy & { id: string })[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const refresh = useEffectEvent(() => {
    try { setStudies(listStudies()); setError(''); }
    catch { setError('Não foi possível acessar o armazenamento deste navegador.'); }
    setLoading(false);
  });
  useEffect(() => {
    // Read browser-only storage after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    const update = () => refresh();
    window.addEventListener('storage', update);
    window.addEventListener('focus', update);
    return () => { window.removeEventListener('storage', update); window.removeEventListener('focus', update); };
  }, []);
  return <main className="page flashcards-page">
    <h1>Meus estudos</h1>
    <p>Seus materiais e seu progresso ficam salvos neste navegador e neste aparelho.</p>
    <div className="row"><a className="button primary" href="/estudar">Novo estudo</a><a className="button secondary" href="/flashcards">Novo baralho</a></div>
    {loading && <p role="status">Abrindo seus estudos…</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && !studies.length && <p>Crie um estudo ou um baralho. Ele aparecerá aqui automaticamente.</p>}
    {studies.map(study => <article className="panel stack" key={study.id}>
      <small>{study.kind === 'study' ? 'Flashcards e simulado' : 'Baralho de flashcards'}</small>
      <h2 style={{ overflowWrap: 'anywhere' }}>{study.title}</h2>
      <p>{progress(study.data)}</p>
      <time dateTime={study.updatedAt}>Última atividade em {new Date(study.updatedAt).toLocaleString('pt-BR')}</time>
      <Link className="button primary" href={(study.kind === 'study' ? '/estudar' : '/flashcards') + '?estudo=' + encodeURIComponent(study.id)}>Continuar estudo</Link>
    </article>)}
  </main>;
}
