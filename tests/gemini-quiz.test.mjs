import test from 'node:test';
import assert from 'node:assert/strict';
import { geminiQuiz } from '../features/ai/gemini-quiz.mjs';

const input = { theme: 'Frações', audience: '6º ano', difficulty: 'fácil', amount: 1 };
const question = { prompt: 'Qual fração vale meio?', topic: 'Equivalência', choices: ['1/4','2/4','3/4','4/4'], correct: 1 };

test('Gemini envia o pedido do quiz e preserva subtema, alternativas e gabarito', async t => {
  const original = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'chave-de-teste';
  t.after(() => { if (original === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = original; });
  let output = question;
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    const body = JSON.parse(options.body);
    assert.deepEqual(JSON.parse(body.contents[0].parts[0].text), {
      tema: 'Frações', publico: '6º ano', quantidade: 1, dificuldade: 'fácil',
    });
    return Response.json({ candidates: [{content: {parts: [{text: JSON.stringify({questions: [output]})}]}}] });
  });
  const [draft] = await geminiQuiz(input);
  assert.equal(draft.correct, 1);
  assert.deepEqual(draft.choices, question.choices);
  assert.equal(draft.topic, question.topic);
  assert.equal(draft.source.generated, true);
  output = { ...question, correct: null };
  await assert.rejects(geminiQuiz(input), {status: 502});
  await assert.rejects(geminiQuiz({...input, amount: 11}), {status: 400});
});
