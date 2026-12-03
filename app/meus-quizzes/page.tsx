'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { decodeQuiz, listQuizzes, quizPrefix, readyForClass, saveQuiz, startQuiz, type SavedQuiz } from '@/features/quiz/library';

export default function MyQuizzes() {
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  const [quizzes, setQuizzes] = useState<ReturnType<typeof listQuizzes>>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const refresh = useEffectEvent(() => {
    try { setQuizzes(listQuizzes()); }
    catch { setError('Não foi possível abrir os quizzes deste navegador.'); }
    setLoading(false);
  });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Read browser-only storage after hydration.
    refresh();
    const sync = () => refresh();
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', sync);
    return () => { window.removeEventListener('storage', sync); window.removeEventListener('pageshow', sync); };
  }, []);

  async function importFile(file: File) {
    setError(''); setMessage('');
    try {
      let quiz: SavedQuiz;
      try { quiz = decodeQuiz(await file.text()); }
      catch { throw new Error('Arquivo inválido. Escolha um quiz exportado pelo Spincraft.'); }
      saveQuiz(crypto.randomUUID(), quiz.draft);
      setQuizzes(listQuizzes());
      setMessage('Quiz importado neste aparelho.');
    } catch (issue) { setError(issue instanceof Error ? issue.message : 'Não foi possível importar o arquivo.'); }
  }
  function exportFile(id: string) {
    setError('');
    try {
      const record = decodeQuiz(localStorage.getItem(quizPrefix + id) || '');
      const url = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2)], {type: 'application/json'}));
      const link = document.createElement('a');
      link.href = url;
      link.download = (record.draft.title.trim().replace(/[^\p{L}\p{N} _-]/gu, '').slice(0,70) || 'quiz') + '.spincraft.json';
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setError('Não foi possível exportar este quiz.'); }
  }
  async function launch(id: string) {
    setBusy(id); setError('');
    try {
      const {draft} = decodeQuiz(localStorage.getItem(quizPrefix + id) || '');
      const pin = await startQuiz(draft);
      router.push('/sala/' + pin);
    } catch (issue) { setError(issue instanceof Error ? issue.message : 'Não foi possível iniciar.'); setBusy(''); }
  }
  return <main className="page stack" style={{maxWidth:850,alignContent:'start'}}>
    <div className="page-head"><h1>Meus quizzes</h1><p>Seus quizzes ficam neste navegador. Para levar um deles a outro aparelho, exporte o arquivo e importe por aqui.</p></div>
    <div className="row"><Link className="button primary" href="/criar">Criar quiz</Link>
      <button className="button secondary" onClick={() => picker.current?.click()}>Importar quiz</button>
      <input hidden ref={picker} type="file" accept=".json,application/json" aria-label="Arquivo do quiz" onChange={e => {
        const file = e.target.files?.[0]; e.target.value = ''; if (file) void importFile(file);
      }}/></div>
    {error && <p role="alert" className="notice error">{error}</p>}
    {message && <p role="status" className="notice">{message}</p>}
    {loading ? <p role="status">Carregando…</p> : !quizzes.length && <p className="panel">Você ainda não tem quizzes salvos. Crie o primeiro ou importe um arquivo.</p>}
    {quizzes.map(({id,draft,updatedAt}) => {
      const pending = draft.questions.filter(q => !q.approved).length;
      return <article key={id} className="panel stack">
        <div><h2 style={{overflowWrap:'anywhere'}}>{draft.title || 'Quiz sem título'}</h2>
          <p>{draft.questions.length} {draft.questions.length === 1 ? 'pergunta' : 'perguntas'}{pending > 0 && ` · ${pending} para revisar`}</p>
          <small>Salvo em {new Date(updatedAt).toLocaleString('pt-BR')}</small></div>
        <div className="row">
          {readyForClass(draft) && <button className="button primary" disabled={!!busy} onClick={() => launch(id)}>{busy === id ? 'Abrindo sala…' : 'Iniciar com a turma'}</button>}
          <Link className="button secondary" href={'/criar?quiz=' + encodeURIComponent(id)}>Continuar editando</Link>
          <button className="icon-button" onClick={() => exportFile(id)}>Exportar quiz</button>
        </div>
      </article>;
    })}
  </main>;
}
