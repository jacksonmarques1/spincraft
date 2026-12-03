import type { NextRequest } from 'next/server';
import { fromEnem, fromOpenTrivia } from '@/features/content/sources.mjs';
import { aiAvailable, fromAi } from '@/features/ai/generate.mjs';
import { geminiAvailable } from '@/features/ai/gemini.mjs';
import { geminiQuiz } from '@/features/ai/gemini-quiz.mjs';
import { errorResponse, json } from '@/lib/http';

export async function GET() {
  return json({ aiAvailable: aiAvailable(), geminiAvailable: geminiAvailable(), sources: [
    { id: 'enem', name: 'ENEM · Maritaca AI', category: 'Questões', available: true },
    { id: 'trivia', name: 'Open Trivia DB', category: 'Questões', available: true },
    ...['Open Library', 'Openverse', 'IBGE', 'NASA'].map((name) => ({ id: name.toLowerCase().replace(' ', '-'), name, category: name === 'Openverse' ? 'Imagens' : name === 'IBGE' ? 'Notícias e pesquisas' : 'Referências', available: true })),
  ] });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (body.source === 'gemini') return json({ questions: await geminiQuiz(body, request.signal) });
    if (body.source === 'trivia') return json({ questions: await fromOpenTrivia(body.amount) });
    if (body.source === 'enem') return json({ questions: await fromEnem(body.year, body.amount, body.topic, body.excludedIds) });
    if (body.source === 'ai') return json({ questions: await fromAi(body) });
    return json({ error: 'Escolha uma fonte disponível.' }, 400);
  } catch (error) { return errorResponse(error); }
}
