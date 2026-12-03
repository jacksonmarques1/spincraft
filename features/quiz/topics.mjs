import templateTopics from './template-topics.json' with { type: 'json' };

export function templateTopic(prompt) {
  return Object.hasOwn(templateTopics, prompt) ? templateTopics[prompt] : '';
}

export function questionTopic(question) {
  return question.topic || templateTopic(question.prompt) || 'Conhecimentos gerais';
}

export function availableTopics(questions, used) {
  const topics = new Map();
  for (const question of questions) {
    if (used.includes(question.id)) continue;
    const label = questionTopic(question);
    const key = label.normalize('NFC').toLocaleLowerCase('pt-BR');
    if (!topics.has(key)) topics.set(key, { id: key, label, questions: [] });
    topics.get(key).questions.push(question.id);
  }
  return [...topics.values()];
}
