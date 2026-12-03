import { DomainError, text } from '../../lib/domain.mjs';
import { validateQuestions } from '../quiz/rules.mjs';

export function aiAvailable() { return !!(process.env.OPENAI_API_KEY && process.env.SPINCRAFT_AI_MODEL); }

export async function fromAi(input) {
  if (!aiAvailable()) throw new DomainError('Geração por IA indisponível: configure a chave e o modelo no servidor.', 503);
  const theme = text(input.theme, 120), audience = text(input.audience, 80);
  const difficulty = ['fácil', 'média', 'difícil'].includes(input.difficulty) ? input.difficulty : 'média';
  let response;
  try { response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', signal: AbortSignal.timeout(20000),
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: process.env.SPINCRAFT_AI_MODEL, response_format: { type: 'json_object' }, messages: [
      { role: 'system', content: 'Crie 3 perguntas educativas em português do Brasil. Responda somente JSON: {"questions":[{"kind":"multiple","prompt":"...","choices":["...","...","...","..."],"correct":0}]}. Não invente fontes ou referências.' },
      { role: 'user', content: `Tema: ${theme}. Público: ${audience}. Dificuldade: ${difficulty}.` },
    ] }),
  }); } catch { throw new DomainError('Não foi possível conectar ao provedor de IA. Seu conteúdo foi preservado.', 502); }
  if (!response.ok) throw new DomainError('A geração falhou. Seu conteúdo atual foi preservado.', 502);
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== 'string') throw new DomainError('A IA retornou um formato inesperado.', 502);
  let parsed;
  try { parsed = JSON.parse(content); } catch { throw new DomainError('A IA retornou um formato inesperado.', 502); }
  if (!Array.isArray(parsed.questions)) throw new DomainError('A IA retornou um formato inesperado.', 502);
  try {
    return validateQuestions(parsed.questions.map((question) => ({ ...question, source: { name: 'IA', id: '', attribution: 'Rascunho gerado por IA · revise antes de usar', url: 'https://platform.openai.com/docs/api-reference/chat', generated: true } })));
  } catch { throw new DomainError('A IA retornou perguntas inválidas. Revise o pedido e tente novamente.', 502); }
}
