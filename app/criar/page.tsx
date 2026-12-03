'use client';
import { Suspense, useEffect, useEffectEvent, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { getGalleryQuiz } from '@/features/quiz/gallery-quizzes';
import { QuestionEditor, type QuestionDraft } from '@/features/quiz/QuestionEditor/QuestionEditor';
import { classroomQuestions, classroomQuizTitle } from '@/features/quiz/classroom-quiz';
import { ResourceSearch } from '@/features/content/ResourceSearch';
import { decodeQuiz, quizPrefix, saveQuiz, startQuiz, type QuizDraft } from '@/features/quiz/library';
import './Criar.css';

type Mode = 'quiz' | 'wheel-quiz';
type Catalog = { aiAvailable: boolean; geminiAvailable: boolean };
const blankQuestion = (): QuestionDraft => ({ kind: 'multiple', prompt: '', choices: ['', '', '', ''], correct: 0, image: '', imageAlt: '', approved: true });

export default function CreatePage() {
  return <Suspense fallback={<main className="page" role="status">Abrindo o editor…</main>}><CreateFromModel /></Suspense>;
}

function CreateFromModel() {
  const search = useSearchParams();
  const id = search.get('modelo');
  const template = getGalleryQuiz(id);
  return <CreateActivity key={JSON.stringify([id, search.get('quiz')])} template={template} initialTopic={template?.area === 'tecnologia' ? 'escolher' : template && id ? id : ''} />;
}

function CreateActivity({ template, initialTopic }: { template: ReturnType<typeof getGalleryQuiz>; initialTopic: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(template?.mode ?? 'quiz');
  const [title, setTitle] = useState(template?.title ?? '');
  const [questions, setQuestions] = useState<QuestionDraft[]>(() => template?.questions() ?? []);
  const [settings, setSettings] = useState({ combo: false, bonusRound: false, duration: 30 });
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [source, setSource] = useState('enem');
  const [year, setYear] = useState(2024);
  const [enemTopic, setEnemTopic] = useState(initialTopic);
  const importedEnemIds = useRef(new Set<string>());
  const [amount, setAmount] = useState(3);
  const [theme, setTheme] = useState(template?.title ?? '');
  const [audience, setAudience] = useState('');
  const [difficulty, setDifficulty] = useState('média');
  const themeField = useRef<HTMLInputElement>(null);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const importRequest = useRef<AbortController | null>(null);
  const latestQuestions = useRef(questions);
  const [message, setMessage] = useState('');
  const [importError, setImportError] = useState('');
  const editor = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');
  const saved = useRef({ id: '', raw: '', content: '' });
  const resumeIndex = useRef(-1);
  const content = JSON.stringify({mode, title, questions, settings} satisfies QuizDraft);
  const restore = useEffectEvent(() => {
    const url = new URL(window.location.href);
    const id = new URLSearchParams(url.hash.slice(1)).get('rascunho') || url.searchParams.get('quiz');
    if (id) {
      try {
        const raw = localStorage.getItem(quizPrefix + id) || '';
        const {draft} = decodeQuiz(raw);
        saved.current = { id, raw, content: JSON.stringify({mode:draft.mode, title:draft.title, questions:draft.questions, settings:draft.settings}) };
        setMode(draft.mode); setTitle(draft.title); setQuestions(draft.questions); setSettings(draft.settings);
        setTheme(draft.title);
        draft.questions.filter(q => q.source?.name.startsWith('ENEM')).forEach(q => importedEnemIds.current.add(q.source!.id));
        resumeIndex.current = draft.questions.findIndex(q => !q.approved);
        setSaveStatus('Salvo neste aparelho');
      } catch { setUnavailable(true); }
    }
    setLoaded(true);
  });
  // Browser storage is available only after hydration; restore it before enabling writes.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { restore(); }, []);
  useEffect(() => {
    if (loaded && resumeIndex.current >= 0) {
      editor.current?.children[resumeIndex.current]?.querySelector('textarea')?.focus();
      resumeIndex.current = -1;
    }
  }, [loaded]);
  const persist = useEffectEvent(() => {
    if (unavailable || !loaded || content === saved.current.content) return;
    if (!saved.current.id && !title && !questions.length && mode === 'quiz' && settings.duration === 30 && !settings.combo && !settings.bonusRound) return;
    try {
      const conflict = saved.current.id && localStorage.getItem(quizPrefix + saved.current.id) !== saved.current.raw;
      const id = !saved.current.id || conflict ? crypto.randomUUID() : saved.current.id;
      const raw = saveQuiz(id, {mode, title, questions, settings});
      if (id !== saved.current.id) {
        const url = new URL(window.location.href);
        url.hash = 'rascunho=' + id;
        window.history.replaceState(window.history.state, '', url);
      }
      saved.current = {id, raw, content};
      setSaveStatus(conflict ? 'Uma cópia foi salva para preservar as alterações nas duas abas.' : 'Salvo neste aparelho');
    } catch { setSaveStatus('O navegador não conseguiu salvar as alterações neste aparelho.'); }
  });
  // Report success only after the browser has accepted the write.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { persist(); }, [content, loaded]);
  useEffect(() => { latestQuestions.current = questions; }, [questions]);
  useEffect(() => () => importRequest.current?.abort(), []);
  useEffect(() => { fetch('/api/content', { signal: AbortSignal.timeout(10000) }).then((response) => response.json()).then(setCatalog).catch(() => setMessage('O catálogo está indisponível no momento.')); }, []);
  function editQuestion(index: number, update: Partial<QuestionDraft>) {
    setQuestions((current) => current.map((question, position) => position === index ? { ...question, ...update, approved: question.source ? false : true } : question));
  }
  function loadClassroomQuiz() {
    setTitle((current) => current.trim() ? current : template?.title ?? classroomQuizTitle);
    setQuestions(template ? template.questions() : classroomQuestions());
    setEnemTopic(template ? initialTopic : 'agua');
    setError('');
  }
  async function importQuestions() {
    if (importRequest.current) return;
    const controller = new AbortController();
    importRequest.current = controller;
    setImporting(true); setImportError(''); setMessage('');
    try {
      const body = source === 'ai' || source === 'gemini' ? { source, theme, audience, difficulty, amount } : source === 'enem'
        ? { source, year, amount, topic: enemTopic, excludedIds: [...importedEnemIds.current] }
        : { source, amount };
      const response = await fetch('/api/content', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(source === 'gemini' ? 65000 : 25000)]),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Falha na importação.');
      if (!Array.isArray(data.questions) || !data.questions.length) throw new Error('A fonte não retornou perguntas. Tente outro ano ou fonte.');
      if (latestQuestions.current.length + data.questions.length > 50) throw new Error('O quiz aceita até 50 perguntas. Reduza a quantidade da importação ou remova perguntas do editor.');
      if (source === 'enem') {
        for (const question of data.questions) importedEnemIds.current.add(question.source.id);
      }
      setQuestions((current) => [...current, ...data.questions.map((item: QuestionDraft) => ({ ...item, approved: false }))]);
      const partial = source === 'enem' && data.questions.length < amount ? ' Estas eram as últimas disponíveis para este ano e tema.' : '';
      setMessage(`${data.questions.length} pergunta(s) adicionada(s) como rascunho. Revise e aprove cada uma.${partial}`);
    } catch (issue) {
      if (controller.signal.aborted) setMessage('Busca cancelada. Você pode continuar editando ou tentar novamente.');
      else setImportError(issue instanceof Error && issue.name === 'TimeoutError' ? 'A fonte demorou para responder. Tente novamente ou escolha outra fonte.' : issue instanceof Error ? issue.message : 'Não foi possível importar.');
    } finally {
      importRequest.current = null;
      setImporting(false);
    }
  }
  async function create() {
    setCreating(true); setError('');
    try {
      const pin = await startQuiz({ mode, title, questions, settings });
      router.push(`/sala/${pin}`);
    } catch (issue) { setError(issue instanceof Error ? issue.message : 'Não foi possível criar a sala.'); setCreating(false); }
  }
  const modeLabel = mode === 'quiz' ? 'Quiz em sequência' : 'Roleta com perguntas';
  if (!loaded) return <main className="page" role="status">Abrindo o editor…</main>;
  if (unavailable) return <main className="page"><p role="alert">Este quiz não está disponível neste navegador.</p><Link className="button secondary" href="/meus-quizzes">Abrir Meus quizzes</Link></main>;
  return <main className="page"><div className="page-head"><span className="eyebrow">Seu estúdio</span><h1>Vamos criar uma atividade?</h1><p>Escolha o formato, prepare o conteúdo e abra uma sala. Você continua no controle pelo seu dispositivo.</p>{initialTopic === 'palavras' && <Link className="button secondary" href="/palavras">Jogar com pistas e palavras secretas</Link>}</div>
    <div className="row space-between"><Link className="icon-button" href="/meus-quizzes">Meus quizzes</Link><small role="status">{saveStatus}</small></div>
    <div className="tabs" role="tablist" aria-label="Tipo de atividade">{([['quiz','Quiz'],['wheel-quiz','Roleta + quiz']] as const).map(([value,label]) => <button key={value} className="tab" role="tab" aria-selected={mode === value} onClick={() => { setMode(value); setError(''); }} type="button">{label}</button>)}</div>
    <div className="two-col"><div className="stack"><section className="panel stack"><h2>Dados da atividade</h2><label className="field">Nome da atividade<input value={title} maxLength={100} onChange={(event) => setTitle(event.target.value)} placeholder="Ex.: Revisão da turma" /></label><div className="mode-preview"><strong>{modeLabel}</strong><p>{mode === 'quiz' ? 'As perguntas aparecem na ordem criada. O anfitrião libera cada gabarito.' : 'Escreva um tema em cada pergunta. Perguntas com o mesmo tema compartilham uma fatia. Gire a roleta e abra uma pergunta do tema sorteado.'}</p></div></section>
      <section className="panel stack">
        <div className="row space-between">
          <h2>Perguntas</h2>
          {catalog?.geminiAvailable && <button className="button secondary" type="button" disabled={creating || importing || questions.length >= 50}
            onClick={() => { setSource('gemini'); setImportError(''); setMessage(''); requestAnimationFrame(() => themeField.current?.focus()); }}>Gerar com Gemini</button>}
          <button className="button ghost" type="button" disabled={creating || questions.length >= 50} onClick={() => setQuestions((current) => [...current, blankQuestion()])}>Adicionar pergunta</button>
        </div>
        {questions.length === 0 ? (
          <div className="classroom-quiz">
            <div>
              <h3>{template?.title ?? 'Revisão para a turma'}</h3>
              <p>{template ? 'Carregue novamente as perguntas deste modelo.' : 'Três perguntas editáveis sobre o caminho da água. Disponíveis sem internet.'}</p>
            </div>
            <button className="button secondary" type="button" disabled={creating || importing} onClick={loadClassroomQuiz}>Usar quiz pronto</button>
          </div>
        ) : <div className="stack" ref={editor}>{questions.map((question, index) => (
          <QuestionEditor
            key={index}
            showTopic={mode === 'wheel-quiz'}
            question={question}
            index={index}
            onChange={(update) => editQuestion(index, update)}
            onRemove={() => setQuestions((current) => current.filter((_, position) => position !== index))}
            onApprove={() => setQuestions((current) => current.map((item, position) => position === index ? { ...item, approved: true } : item))}
          />
        ))}</div>}
      </section>
      <section className="panel stack"><h2>Regras da rodada</h2><label className="field">Tempo por pergunta<select value={settings.duration} onChange={(event) => setSettings((current) => ({ ...current, duration: Number(event.target.value) }))}><option value={15}>15 segundos</option><option value={30}>30 segundos</option><option value={60}>60 segundos</option><option value={120}>120 segundos</option></select></label><label className="check"><input type="checkbox" checked={settings.combo} onChange={(event) => setSettings((current) => ({ ...current, combo: event.target.checked }))}/>Combo de acertos (bônus limitado a 60 pontos)</label><label className="check"><input type="checkbox" checked={settings.bonusRound} onChange={(event) => setSettings((current) => ({ ...current, bonusRound: event.target.checked }))}/>Rodada bônus a cada 3 perguntas (+50 pontos)</label></section>

      {error && <div className="notice error" role="alert">{error}</div>}
      <button className="button primary" type="button" disabled={creating || importing} onClick={create}>{creating ? 'Preparando sala…' : 'Criar sala e receber PIN'}</button>
      </div>
      <aside className="stack">
        <section className="panel stack" aria-busy={importing}>
          <h2>Gerar ou importar perguntas</h2>
          <fieldset className="import-fields stack" disabled={importing || creating}>
            <label className="field">Fonte das perguntas
              <select value={source} onChange={(event) => { setSource(event.target.value); setMessage(''); setImportError(''); }}>
                <option value="gemini" disabled={!catalog?.geminiAvailable}>Google Gemini {!catalog?.geminiAvailable && '· indisponível'}</option>
                <option value="enem">ENEM · Maritaca AI</option>
                <option value="trivia">Open Trivia DB (em inglês)</option>
                <option value="ai" disabled={!catalog?.aiAvailable}>Sugestões com IA {!catalog?.aiAvailable && '· indisponível'}</option>
              </select>
            </label>
            {source === 'enem' && <label className="field">Ano<select value={year} onChange={(event) => setYear(Number(event.target.value))}>{[2024,2023,2022].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>}
            {source === 'enem' && <label className="field">Tema das questões<select value={enemTopic} onChange={(event) => setEnemTopic(event.target.value)}>
              {template?.area === 'tecnologia' && <option value="escolher" disabled>Escolha um tema disponível no ENEM</option>}
              <option value="">Todos os temas</option><option value="matematica">Matemática</option>
              <option value="geografia">Geografia</option><option value="agua">Água e meio ambiente</option>
              <option value="palavras">Língua portuguesa</option>
            </select></label>}
            {(source === 'ai' || source === 'gemini') && <>
              <label className="field">Tema do quiz<input ref={themeField} maxLength={120} value={theme} onChange={(event) => setTheme(event.target.value)}/></label>
              <label className="field">{source === 'gemini' ? 'Público (opcional)' : 'Público'}<input maxLength={80} value={audience} onChange={(event) => setAudience(event.target.value)}/></label>
              <label className="field">Dificuldade<select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option>fácil</option><option>média</option><option>difícil</option></select></label>
            </>}
            {source !== 'ai' && <label className="field">Quantidade<select value={amount} onChange={(event) => setAmount(Number(event.target.value))}>{[1,2,3,5,10].map((number) => <option key={number} value={number}>{number}</option>)}</select></label>}
          </fieldset>
          <button className="button secondary" type="button" onClick={importQuestions} disabled={creating || importing || questions.length >= 50 || (source === 'enem' && enemTopic === 'escolher') || (source === 'gemini' && (!theme.trim() || questions.length + amount > 50))}>{source === 'gemini' ? importing ? 'Gerando com Gemini…' : 'Gerar perguntas' : importing ? 'Buscando…' : source === 'ai' ? 'Gerar rascunhos' : 'Importar rascunhos'}</button>
          {source === 'gemini' && questions.length + amount > 50 && <p className="muted">Reduza a quantidade para respeitar o limite de 50 perguntas por quiz.</p>}
          {importing && <button className="button ghost" type="button" onClick={() => importRequest.current?.abort()}>Cancelar busca</button>}
          {importError && <div className="notice error" role="alert">{importError}</div>}
          {message && <div className="notice" role="status">{message}</div>}
          {source === 'gemini' && !importing && questions.some(q => !q.approved) && <button className="button ghost" type="button" onClick={() => editor.current?.children[questions.findIndex(q => !q.approved)]?.querySelector('textarea')?.focus()}>Revisar perguntas</button>}
        </section>
        <ResourceSearch disabled={creating || questions.length >= 50} onUse={(question) => {
          setQuestions((current) => current.length < 50 ? [...current, question] : current);
          setError('');
          requestAnimationFrame(() => {
            const added = editor.current?.lastElementChild;
            added?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            added?.querySelector('textarea')?.focus({ preventScroll: true });
          });
        }}/>
      </aside>
    </div>
  </main>;
}
