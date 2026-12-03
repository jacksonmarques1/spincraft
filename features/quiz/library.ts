import type { QuestionDraft } from './QuestionEditor/QuestionEditor';

export type QuizDraft = {
  mode: 'quiz' | 'wheel-quiz';
  title: string;
  questions: QuestionDraft[];
  settings: { combo: boolean; bonusRound: boolean; duration: number };
};
export type SavedQuiz = { version: 1; kind: 'spincraft-quiz'; updatedAt: string; draft: QuizDraft };
export const quizPrefix = 'spincraft:quiz:v1:';

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function safeLink(value: unknown) {
  return typeof value === 'string' && (!value || /^https:\/\//i.test(value));
}
function validQuestion(q: unknown) {
  if (!object(q)) return false;
  const src = q.source;
  return (q.kind === 'multiple' || q.kind === 'boolean') && typeof q.prompt === 'string' &&
    Array.isArray(q.choices) && q.choices.length >= 2 && q.choices.length <= 5 && q.choices.every(v => typeof v === 'string') &&
    typeof q.correct === 'number' && Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.choices.length &&
    typeof q.approved === 'boolean' && typeof q.image === 'string' && typeof q.imageAlt === 'string' &&
    (q.topic === undefined || typeof q.topic === 'string') &&
    (src == null || (object(src) && typeof src.name === 'string' && typeof src.attribution === 'string' &&
      typeof src.id === 'string' && safeLink(src.url) && (src.generated === undefined || typeof src.generated === 'boolean')));
}
export function decodeQuiz(raw: string): SavedQuiz {
  const value = JSON.parse(raw);
  const d = value?.draft;
  if (value?.kind !== 'spincraft-quiz' || value.version !== 1 || !Number.isFinite(Date.parse(value.updatedAt)) ||
    !d || typeof d.title !== 'string' || !['quiz','wheel-quiz'].includes(d.mode) ||
    !Array.isArray(d.questions) || d.questions.length > 50 || !d.questions.every(validQuestion) ||
    typeof d.settings?.combo !== 'boolean' || typeof d.settings?.bonusRound !== 'boolean' ||
    !Number.isInteger(d.settings.duration) || d.settings.duration < 10 || d.settings.duration > 120)
    throw new Error('Escolha um arquivo exportado em Meus quizzes.');
  return value;
}
export function saveQuiz(id: string, draft: QuizDraft) {
  const record: SavedQuiz = { kind: 'spincraft-quiz', version: 1, updatedAt: new Date().toISOString(), draft };
  const raw = JSON.stringify(record);
  localStorage.setItem(quizPrefix + id, raw);
  return raw;
}
export function listQuizzes() {
  const rows: (SavedQuiz & {id: string})[] = [];
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(quizPrefix)) continue;
    try { rows.push({ ...decodeQuiz(localStorage.getItem(key) || ''), id: key.slice(quizPrefix.length) }); }
    catch { /* Keep other valid quizzes available. */ }
  }
  return rows.sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
}
export function readyForClass(draft: QuizDraft) {
  return Boolean(draft.title.trim()) && draft.questions.length > 0 && draft.questions.every(q =>
    q.approved && q.prompt.trim() && q.choices.every(c => c.trim()) &&
    new Set(q.choices.map(c => c.trim().toLowerCase())).size === q.choices.length &&
    (!q.image || (safeLink(q.image) && q.imageAlt.trim())) && (draft.mode !== 'wheel-quiz' || q.topic?.trim()));
}
export async function startQuiz({ mode, title, questions, settings }: QuizDraft) {
  if (mode === 'wheel-quiz' && questions.some(q => !q.topic?.trim())) throw new Error('Preencha o tema de cada pergunta para montar a roleta.');
  if (questions.some(q => !q.approved)) throw new Error('Revise e aprove todas as perguntas importadas ou geradas.');
  const res = await fetch('/api/rooms', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({action: 'create', mode, title, questions, settings}), signal: AbortSignal.timeout(15000) });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || 'Não foi possível criar a sala.');
  return String(result.pin);
}
