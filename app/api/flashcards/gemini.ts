import { json, errorResponse } from '@/lib/http';
import { DomainError } from '@/lib/domain.mjs';
import { geminiJson } from '@/features/ai/gemini.mjs';

export async function geminiDeck(input: string, count: number, difficulty = 'medio', questionStyle = 'misto') {
  try {
    const deck = await geminiJson({
        systemInstruction: { parts: [{ text: 'Elabore questões em português brasileiro, com linguagem clara e nível adequado ao assunto. Respeite o tipo solicitado: objetiva (aplicação direta de conceitos), interpretativa (análise de texto ou situação), ou misto (distribuição equilibrada dos dois tipos). Respeite a dificuldade solicitada: facil (conceitos introdutórios e uma etapa de raciocínio), medio (aplicação contextualizada), dificil (análise de várias condições e alternativas plausíveis). Questões objetivas devem ter contexto de 35 a 65 palavras; interpretativas devem conter um texto-base ou situação de 90 a 160 palavras seguido de uma pergunta de interpretação. Inclua no enunciado todo o material necessário. Se receber anotações, respeite os conceitos do texto e não invente referências bibliográficas. Evite aumentar o enunciado com conteúdo irrelevante. Cada questão terá quatro alternativas distintas e plausíveis, uma única correta. Varie a posição da resposta. Retorne JSON com title e cards. Cada cartão terá context (texto-base completo com o contexto solicitado, obrigatório), front (pergunta sobre esse contexto), choices (alternativas), back (texto exato da correta), explanation (por que essa alternativa é correta e o raciocínio envolvido), hint (uma dica prática de como resolver questões semelhantes, sem apenas repetir o gabarito), questionType (objetiva ou interpretativa).' }] },
        contents: [{ role: 'user', parts: [{ text: JSON.stringify({ quantidade: count, dificuldade: difficulty, tipo: questionStyle, material: input }) }] }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: {
          type: 'OBJECT', required: ['title','cards'], properties: { title: { type: 'STRING' }, cards: { type: 'ARRAY', minItems: count, maxItems: count, items: {
            type: 'OBJECT', required: ['context','front','choices','back','explanation','hint','questionType'], properties: { context: { type: 'STRING', description: 'Contexto obrigatório. Nas objetivas, 35 a 65 palavras. Nas interpretativas, um texto-base original com 90 a 160 palavras, incluindo os dados ou argumentos a analisar.' }, explanation: { type: 'STRING' }, hint: { type: 'STRING' }, questionType: { type: 'STRING', enum: questionStyle === 'misto' ? ['objetiva', 'interpretativa'] : [questionStyle] }, front: { type: 'STRING' }, back: { type: 'STRING' }, choices: { type: 'ARRAY', items: { type: 'STRING' } } },
          } } },
        } },
    }, undefined);
    if (!Array.isArray(deck.cards)) throw new Error();
    const cards = deck.cards.filter((card: { context?: string; front?: string; back?: string; choices?: string[]; explanation?: string; hint?: string; questionType?: string } | null) =>
      typeof card?.context === 'string' && card.context.trim().length >= 100 && typeof card.front === 'string' && card.front.trim() && typeof card.back === 'string' && Array.isArray(card.choices) &&
      card.choices.length === 4 && card.choices.every(c => typeof c === 'string' && c.trim()) &&
      new Set(card.choices.map(c => c.trim().toLowerCase())).size === 4 && card.choices.includes(card.back) &&
      typeof card.explanation === 'string' && card.explanation.trim() &&
      typeof card.hint === 'string' && card.hint.trim() &&
      ['objetiva', 'interpretativa'].includes(card.questionType || '')).slice(0,count).map((card: { context: string; front: string; back: string; choices: string[]; explanation: string; hint: string; questionType: string }) => ({
        front: card.context.trim() + '\n\n' + card.front.trim(), back: card.back, choices: card.choices,
        explanation: card.explanation, hint: card.hint, questionType: card.questionType,
      }));
    if (!cards.length) throw new Error();
    return json({ title: typeof deck.title === 'string' && deck.title.trim() ? deck.title : 'Estudo com Gemini', cards });
  } catch (error) {
    if (error instanceof DomainError) return errorResponse(error);
    return json({ error: 'O Gemini não entregou questões utilizáveis. Tente novamente ou use suas anotações neste aparelho.' }, 502);
  }
}
