import { DomainError } from '../../lib/domain.mjs';

export function geminiAvailable() { return Boolean(process.env.GEMINI_API_KEY?.trim()); }

export async function geminiJson(payload, signal) {
  if (!geminiAvailable()) throw new DomainError('Configure GEMINI_API_KEY para gerar a atividade.', 503);
  const model = process.env.SPINCRAFT_GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const timeout = AbortSignal.timeout(60000);
  let response;
  try {
    response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST', cache: 'no-store', signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY.trim() },
      body: JSON.stringify(payload),
    });
  } catch { throw new DomainError('O Gemini não respondeu a tempo. Tente novamente.', 502); }
  if (response.status === 429) throw new DomainError('O Gemini atingiu o limite de uso. Tente novamente mais tarde.', 429);
  if (!response.ok) throw new DomainError('O Gemini não conseguiu gerar a atividade. Verifique o acesso ao modelo e tente novamente.', 502);
  try {
    const data = await response.json();
    const parts = data.candidates[0].content.parts;
    return JSON.parse(parts.filter(part => !part.thought).map(part => part.text || '').join(''));
  } catch { throw new DomainError('O Gemini não retornou conteúdo utilizável. Reformule o tema e tente novamente.', 502); }
}
