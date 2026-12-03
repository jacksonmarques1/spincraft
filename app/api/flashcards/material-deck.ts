type Question = { question: string; answers: { answer: string; is_correct: boolean }[] };
type Activity = { type: string; data: { id: number } };

export async function quizgeckoDeck(topic: string, count: number, key: string, inputType: 'topic' | 'text' = 'topic') {
  const signal = AbortSignal.timeout(120000);
  async function call(path: string, body?: object) {
    const response = await fetch('https://api.quizgecko.com/v2/' + path, {
      method: body ? 'POST' : 'GET', signal, cache: 'no-store',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw new Error('Não foi possível concluir a geração pela Quizgecko.');
    return (await response.json()).data;
  }
  const job = await call('generate', { [inputType]: topic, options: { language: 'pt', module_count: 1,
    generate_flashcards: true, generate_questions: true, generate_study_notes: false,
    question_type: 'multiple_choice', number_of_questions: count } });
  if (!Number.isSafeInteger(job?.id)) throw new Error('Resposta inválida da Quizgecko.');
  const path = 'courses/' + job.id;
  let status = job.generation_status;
  while (status !== 'completed') {
    if (status === 'failed' || signal.aborted) throw new Error('A Quizgecko não concluiu o material.');
    await new Promise(resolve => setTimeout(resolve, 2500));
    status = (await call(path + '/generation-status')).generation_status;
  }
  const course = await call(path);
  const activities: Activity[] = course.modules.flatMap((module: { activities: Activity[] }) => module.activities);
  const quiz = activities.find(activity => activity.type === 'quiz');
  if (!quiz) throw new Error('O curso retornou sem questões.');
  const result = await call('quizzes/' + quiz.data.id);
  const questions: Question[] = result.questions;
  const cards = questions.flatMap(q => {
    if (!q.question?.trim() || !Array.isArray(q.answers)) return [];
    const correct = q.answers.filter(a => a.is_correct === true);
    const choices = [...new Set(q.answers.map(a => a.answer?.trim()).filter(Boolean))];
    if (correct.length !== 1 || !correct[0].answer?.trim() || choices.length < 2) return [];
    return [{ front: q.question, back: correct[0].answer.trim(), choices }];
  }).slice(0, count);
  if (!cards.length) throw new Error('O curso retornou sem respostas.');
  return { title: course.title || topic, cards, source: 'https://quizgecko.com/learn/' + encodeURIComponent(course.slug || job.id) };
}
