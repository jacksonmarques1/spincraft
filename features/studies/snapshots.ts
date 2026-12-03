export type StudySnapshot = {
  questionCount?: number; difficulty?: string; questionStyle?: string;
  text: string; provider: string; generatedFor: string;
  items: { term: string; prompt: string; explanation: string; source: string; hint?: string; questionType?: 'objetiva' | 'interpretativa' }[];
  choices: string[][]; mode: 'input' | 'cards' | 'exam'; index: number;
  revealed: boolean; answers: string[]; review: number[]; order: number[];
};
export type FlashcardSnapshot = {
  deck: { title: string; cards: { front: string; back: string }[]; source?: string };
  index: number; back: boolean;
};
const strings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(item => typeof item === 'string');

export function isStudySnapshot(value: unknown): value is StudySnapshot {
  if (!value || typeof value !== 'object') return false;
  const v = value as StudySnapshot;
  if (typeof v.text !== 'string' || typeof v.provider !== 'string' ||
    typeof v.generatedFor !== 'string' || typeof v.revealed !== 'boolean' ||
    !['input', 'cards', 'exam'].includes(v.mode) || !strings(v.answers) ||
    !Array.isArray(v.items) || !Array.isArray(v.choices) ||
    !Array.isArray(v.order) || !Array.isArray(v.review)) return false;
  if (!v.items.every(item => item && [item.term, item.prompt, item.explanation, item.source].every(field => typeof field === 'string'))) return false;
  if (!v.items.every(item => (item.hint === undefined || typeof item.hint === 'string') &&
    (item.questionType === undefined || ['objetiva', 'interpretativa'].includes(item.questionType)))) return false;
  if (v.questionCount !== undefined && ![3, 5, 10].includes(v.questionCount)) return false;
  if (v.difficulty !== undefined && !['facil', 'medio', 'dificil'].includes(v.difficulty)) return false;
  if (v.questionStyle !== undefined && !['misto', 'objetiva', 'interpretativa'].includes(v.questionStyle)) return false;
  if (v.choices.length !== v.items.length || !v.choices.every(strings)) return false;
  const validId = (id: number) => Number.isInteger(id) && id >= 0 && id < v.items.length;
  return v.order.every(validId) && v.review.every(validId) &&
    Number.isInteger(v.index) && v.index >= 0 && v.index <= v.order.length &&
    (v.mode === 'input' || v.order.length > 0);
}

export function isFlashcardSnapshot(value: unknown): value is FlashcardSnapshot {
  if (!value || typeof value !== 'object') return false;
  const v = value as FlashcardSnapshot;
  return typeof v.deck?.title === 'string' && Array.isArray(v.deck.cards) &&
    v.deck.cards.length > 0 && v.deck.cards.every(card => card && typeof card.front === 'string' && typeof card.back === 'string') &&
    (v.deck.source === undefined || typeof v.deck.source === 'string') &&
    typeof v.back === 'boolean' && Number.isInteger(v.index) && v.index >= 0 && v.index < v.deck.cards.length;
}
