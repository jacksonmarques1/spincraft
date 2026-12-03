import test from 'node:test';
import assert from 'node:assert/strict';
import { fromEnem, fromOpenTrivia } from '../features/content/sources.mjs';
import { fromAi } from '../features/ai/generate.mjs';

test('Open Trivia preserva atribuição e gabarito ao embaralhar', async () => {
  const original = globalThis.fetch;
  const encoded = (value) => Buffer.from(value).toString('base64');
  globalThis.fetch = async () => ({ ok:true, json:async () => ({ response_code:0, results:[{ type:encoded('multiple'), question:encoded('Quanto é 2 + 2?'), correct_answer:encoded('4'), incorrect_answers:['1','2','3'].map(encoded) }] }) });
  try {
    const [question] = await fromOpenTrivia(1);
    assert.equal(question.prompt,'Quanto é 2 + 2?');
    assert.equal(question.choices[question.correct],'4');
    assert.equal(question.source.name,'Open Trivia DB');
  } finally { globalThis.fetch = original; }
});

test('ENEM conserva identificador e descrição de imagem', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => ({ ok:true, text:async () => JSON.stringify({id:'questao_01',question:'Veja [[placeholder]]',alternatives:['A','B','C','D','E'],label:'C',figures:['https://raw.githubusercontent.com/piresramon/gpt-4-enem/main/figure.png'],description:['Gráfico de barras']}) });
  try {
    const [question] = await fromEnem(2024,1);
    assert.equal(question.correct,2);
    assert.equal(question.source.id,'2024/questao_01');
    assert.equal(question.imageAlt,'Gráfico de barras');
  } finally { globalThis.fetch = original; }
});

test('ENEM filtra por modelo e entrega só as questões inéditas até esgotar o tema', async (t) => {
  const ids = [6, 53, 69, 136, 137, 138];
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true, text: async () => ids.map((id) => JSON.stringify({
      id: `questao_${String(id).padStart(2, '0')}`, question: `Questão ${id}`, label: 'B',
      alternatives: ['A', 'B', 'C', 'D', 'E'],
    })).join('\n'),
  }));
  const first = await fromEnem(2024, 2, 'matematica');
  assert.equal(first.length, 2);
  const second = await fromEnem(2024, 2, 'matematica', first.map((q) => q.source.id));
  assert.equal(second.length, 1);
  const seen = [...first, ...second].map((q) => q.source.id);
  assert.deepEqual(seen.sort(), ['2024/questao_136', '2024/questao_137', '2024/questao_138']);
  await assert.rejects(fromEnem(2024, 1, 'matematica', seen), /Não há outras questões/);
  assert.equal((await fromEnem(2024, 10, 'agua'))[0].source.id, '2024/questao_69');
  assert.equal((await fromEnem(2024, 10, 'geografia')).length, 2);
  assert.equal((await fromEnem(2024, 10, 'palavras'))[0].source.id, '2024/questao_06');
});

test('IA sem configuração informa indisponibilidade', async () => {
  const key = process.env.OPENAI_API_KEY, model = process.env.SPINCRAFT_AI_MODEL;
  delete process.env.OPENAI_API_KEY; delete process.env.SPINCRAFT_AI_MODEL;
  try { await assert.rejects(fromAi({ theme:'Água', audience:'Turma' }), { status:503 }); }
  finally { if (key) process.env.OPENAI_API_KEY=key; if (model) process.env.SPINCRAFT_AI_MODEL=model; }
});

test('ENEM importa dez questões com enunciados e descrições de imagem completos', async () => {
  const original = globalThis.fetch;
  const description = 'Descrição detalhada da imagem. '.repeat(25);
  const prompt = 'Texto de apoio da questão. '.repeat(100);
  const alternative = 'Uma alternativa com explicação completa. '.repeat(10);
  globalThis.fetch = async () => ({
    ok: true,
    text: async () => Array.from({ length: 10 }, (_, index) => JSON.stringify({
      id: `questao_${index + 1}`,
      question: `${prompt} Veja [[placeholder]]`,
      alternatives: [alternative, 'B', 'C', 'D', 'E'],
      label: 'A',
      figures: ['https://raw.githubusercontent.com/piresramon/gpt-4-enem/main/figure.png'],
      description: [description],
    })).join('\n'),
  });
  try {
    const questions = await fromEnem(2024, 10);
    assert.equal(questions.length, 10);
    assert.equal(questions[1].imageAlt, description.trim());
    assert.ok(questions[1].prompt.includes(prompt));
    assert.equal(questions[1].choices[0], alternative.trim());
  } finally {
    globalThis.fetch = original;
  }
});
