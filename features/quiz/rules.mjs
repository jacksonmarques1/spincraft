import { randomInt, randomUUID } from 'node:crypto';
import { DomainError, text, optionalText, imageUrl } from '../../lib/domain.mjs';

export function validateQuestions(questions) {
  if (!Array.isArray(questions) || questions.length < 1 || questions.length > 50) throw new DomainError('Adicione de 1 a 50 perguntas.');
  return questions.map((question) => {
    const kind = question?.kind === 'boolean' ? 'boolean' : 'multiple';
    const choices = kind === 'boolean' ? ['Verdadeiro', 'Falso'] : question?.choices;
    if (!Array.isArray(choices) || choices.length < 2 || choices.length > 5) throw new DomainError('Cada pergunta precisa de 2 a 5 alternativas.');
    const normalized = choices.map((choice) => text(choice, 2000));
    if (new Set(normalized.map((choice) => choice.toLowerCase())).size !== normalized.length) throw new DomainError('As alternativas não podem ser iguais.');
    const correct = Number(question?.correct);
    if (!Number.isInteger(correct) || correct < 0 || correct >= normalized.length) throw new DomainError('Marque uma resposta correta.');
    return {
      id: randomUUID(), kind, topic: optionalText(question.topic, 40).replace(/\s+/g, ' '), prompt: text(question.prompt, 10000), choices: normalized, correct,
      image: imageUrl(question.image), imageAlt: question.image ? text(question.imageAlt, 4000) : '',
      source: question.source && typeof question.source === 'object' ? {
        name: text(question.source.name, 100), id: optionalText(question.source.id, 100),
        attribution: text(question.source.attribution, 300), url: imageUrl(question.source.url),
        generated: question.source.generated === true,
      } : null,
    };
  });
}

export function sanitizeSettings(input) {
  return { combo: input?.combo === true, bonusRound: input?.bonusRound === true,
    duration: Number.isInteger(input?.duration) && input.duration >= 10 && input.duration <= 120 ? input.duration : 30 };
}

export function chooseUnused(ids, used, pick = randomInt) {
  const remaining = ids.filter((id) => !used.includes(id));
  return remaining.length ? remaining[pick(remaining.length)] : null;
}

export function points(correct, streak, bonusRound, settings) {
  if (!correct) return { base: 0, combo: 0, round: 0, streak: 0 };
  return { base: 100, combo: settings.combo ? Math.min(Math.max(streak, 0) * 20, 60) : 0,
    round: settings.bonusRound && bonusRound ? 50 : 0, streak: streak + 1 };
}
