import { DomainError, optionalText, text } from '../../lib/domain.mjs';
import { validateQuestions } from '../quiz/rules.mjs';
import { geminiJson } from './gemini.mjs';

export async function geminiQuiz(input, signal) {
  const tema = text(input.theme, 120);
  const publico = optionalText(input.audience?.trim?.(), 80) || 'estudantes em geral';
  const quantidade = input.amount;
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 10) throw new DomainError('Escolha de 1 a 10 perguntas.');
  if (!['fácil','média','difícil'].includes(input.difficulty)) throw new DomainError('Escolha uma dificuldade disponível.');
  const deck = await geminiJson({
    systemInstruction: { parts: [{ text: 'Crie um quiz em português brasileiro para jogar ao vivo. Siga o tema, público, dificuldade e quantidade. Crie perguntas distintas, curtas e autossuficientes. Cada uma deve ter quatro alternativas plausíveis e exatamente uma correta. Varie a posição da correta. Em correct use o índice de 0 a 3. Em topic dê um subtema específico de até 40 caracteres, que também poderá aparecer na roleta. Não invente fontes.' }] },
    contents: [{ role: 'user', parts: [{ text: JSON.stringify({ tema, publico, quantidade, dificuldade: input.difficulty }) }] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: {
      type: 'OBJECT', required: ['questions'], properties: { questions: {
        type: 'ARRAY', minItems: quantidade, maxItems: quantidade, items: {
          type: 'OBJECT', required: ['prompt','topic','choices','correct'], properties: {
            prompt: { type: 'STRING' }, topic: { type: 'STRING' },
            choices: { type: 'ARRAY', minItems: 4, maxItems: 4, items: { type: 'STRING' } },
            correct: { type: 'INTEGER', minimum: 0, maximum: 3 },
          },
        },
      } },
    } },
  }, signal);
  try {
    if (!Array.isArray(deck?.questions) || deck.questions.length !== quantidade) throw new Error();
    return validateQuestions(deck.questions.map(({ topic, prompt, choices, correct }) => {
      if (!Array.isArray(choices) || choices.length !== 4 || !Number.isInteger(correct)) throw new Error();
      return { topic: text(topic, 40), prompt, choices, correct,
        source: { name: 'Google Gemini', attribution: 'Pergunta gerada para esta atividade', generated: true } };
    }));
  } catch { throw new DomainError('O Gemini retornou perguntas incompletas. Tente gerar novamente.', 502); }
}
