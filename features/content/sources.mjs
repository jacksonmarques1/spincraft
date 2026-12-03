import { createHash, randomInt } from 'node:crypto';
import { DomainError } from '../../lib/domain.mjs';
import { validateQuestions } from '../quiz/rules.mjs';
import { matchesEnemTopic } from './enem-topics.mjs';

function decode(value) { return Buffer.from(String(value), 'base64').toString('utf8'); }

async function fetchJson(url) {
  let response;
  try { response = await fetch(url, { signal: AbortSignal.timeout(10000), cache: 'no-store' }); }
  catch { throw new DomainError('Não foi possível conectar à fonte externa. Tente novamente.', 502); }
  if (!response.ok) throw new DomainError('A fonte externa está indisponível. Tente novamente.', 502);
  return response.json();
}

export async function fromOpenTrivia(amount) {
  const count = Number(amount);
  if (!Number.isInteger(count) || count < 1 || count > 10) throw new DomainError('Importe de 1 a 10 perguntas.');
  const data = await fetchJson(`https://opentdb.com/api.php?amount=${count}&encode=base64`);
  if (data.response_code !== 0 || !Array.isArray(data.results)) throw new DomainError('A fonte não retornou perguntas. Tente de novo em alguns segundos.', 502);
  return validateQuestions(data.results.map((item) => {
    const type = decode(item.type);
    const correctAnswer = decode(item.correct_answer);
    const choices = [correctAnswer, ...item.incorrect_answers.map(decode)];
    const shifted = type === 'boolean' ? ['Verdadeiro', 'Falso'] : choices;
    if (type !== 'boolean') {
      const index = randomInt(choices.length);
      [shifted[0], shifted[index]] = [shifted[index], shifted[0]];
    }
    return {
      kind: type === 'boolean' ? 'boolean' : 'multiple',
      prompt: decode(item.question), choices: shifted,
      correct: type === 'boolean' ? (correctAnswer === 'True' ? 0 : 1) : shifted.indexOf(correctAnswer),
      source: { name: 'Open Trivia DB', id: createHash('sha256').update(item.question).digest('hex').slice(0, 16), attribution: 'Open Trivia DB · CC BY-SA 4.0', url: 'https://opentdb.com/api_config.php' },
    };
  }));
}

export async function fromEnem(year, amount, topic = '', excludedIds = []) {
  if (![2022, 2023, 2024].includes(Number(year))) throw new DomainError('Escolha um ano entre 2022 e 2024.');
  const count = Number(amount);
  if (!Number.isInteger(count) || count < 1 || count > 10) throw new DomainError('Importe de 1 a 10 perguntas.');
  let response;
  try { response = await fetch(`https://huggingface.co/datasets/maritaca-ai/enem/resolve/main/${year}.jsonl`, { signal: AbortSignal.timeout(12000), cache: 'no-store' }); }
  catch { throw new DomainError('Não foi possível conectar ao dataset ENEM. Tente novamente.', 502); }
  if (!response.ok) throw new DomainError('O dataset ENEM está indisponível. Tente novamente.', 502);
  const body = await response.text();
  if (body.length > 1_000_000) throw new DomainError('O arquivo da fonte excede o limite.', 502);
  const rows = body.split('\n').filter(Boolean).map((line) => JSON.parse(line));
  const valid = rows.filter((row) => Array.isArray(row.alternatives) && row.alternatives.length === 5 &&
    row.alternatives.every((choice) => typeof choice === 'string' && !choice.includes('[[placeholder]]')) &&
    /^[A-E]$/.test(row.label) && typeof row.question === 'string');
  const seen = new Set(Array.isArray(excludedIds) ? excludedIds : []);
  const pool = valid.filter((row) => matchesEnemTopic(row.id, year, topic));
  const selected = [];
  while (pool.length && selected.length < count) {
    const [row] = pool.splice(randomInt(pool.length), 1);
    const id = `${year}/${row.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const image = Array.isArray(row.figures) && row.figures[0]?.startsWith('https://raw.githubusercontent.com/piresramon/gpt-4-enem/') ? row.figures[0] : '';
    const description = Array.isArray(row.description) ? row.description.filter((entry) => typeof entry === 'string').join(' ') : '';
    const question = {
      kind: 'multiple', prompt: row.question.replaceAll('[[placeholder]]', description ? `[Imagem: ${description}]` : '[Consulte a imagem]'),
      choices: row.alternatives, correct: row.label.charCodeAt(0) - 65,
      image, imageAlt: image ? (description || 'Figura da questão do ENEM') : '',
      source: { name: `ENEM ${year} · Maritaca AI`, id, attribution: 'Dataset Maritaca AI ENEM · Apache 2.0', url: 'https://huggingface.co/datasets/maritaca-ai/enem' },
    };
    try { selected.push(...validateQuestions([question])); }
    catch (error) { if (!(error instanceof DomainError)) throw error; }
  }
  if (!selected.length) throw new DomainError('Não há outras questões disponíveis para esta seleção. Tente outro ano ou tema.');
  return selected;
}

