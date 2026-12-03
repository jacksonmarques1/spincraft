import { geminiDeck } from './gemini';
import { json } from '@/lib/http';
import { prepare } from '@/app/estudar/material';
import { quizgeckoDeck } from './material-deck';

export async function GET() {
  return json({ gemini: Boolean(process.env.GEMINI_API_KEY?.trim()), quizgecko: Boolean(process.env.QUIZGECKO_API_KEY?.trim()) });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const input = typeof body?.topic === 'string' ? body.topic.trim() : '';
  const count = body?.count;
  const sourceText = body?.mode === 'quizgecko-text';
  if (sourceText && input.length < 400) return json({ error: 'Cole pelo menos 400 caracteres de material para a Quizgecko.' }, 400);
  const maxLength = sourceText || body?.mode === 'gemini' ? 20000 : body?.mode === 'notes' ? 30000 : 200;
  if (!input || input.length > maxLength || !Number.isInteger(count) || count < 1 || count > 30)
    return json({ error: 'Preencha o material e escolha de 1 a 30 cartões.' }, 400);
  if (body.mode === 'gemini') {
    const difficulty = body.difficulty ?? 'medio';
    const questionStyle = body.questionStyle ?? 'misto';
    if (!['facil', 'medio', 'dificil'].includes(difficulty) || !['misto', 'objetiva', 'interpretativa'].includes(questionStyle))
      return json({ error: 'Escolha uma dificuldade e um tipo de questão disponíveis.' }, 400);
    return geminiDeck(input, count, difficulty, questionStyle);
  }
  if (body.mode === 'notes') {
    const cards = prepare(input).slice(0, count).map(item => ({ front: item.prompt, back: item.term }));
    if (!cards.length) return json({ error: 'Cole frases completas ou escreva termo: definição.' }, 422);
    return json({ title: 'Cartões das minhas anotações', cards });
  }
  const key = process.env.QUIZGECKO_API_KEY?.trim();
  if (!key) return json({ error: 'A geração por assunto precisa de uma chave da Quizgecko.' }, 503);
  try {
    return json(await quizgeckoDeck(input, count, key, sourceText ? 'text' : 'topic'));
  } catch {
    return json({ error: 'A Quizgecko não entregou o material a tempo ou recusou a solicitação. Seu baralho atual foi preservado.' }, 502);
  }
}
