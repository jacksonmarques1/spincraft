import { templateTopic } from './topics.mjs';
import type { QuestionDraft } from './QuestionEditor/QuestionEditor';

export const classroomQuizTitle = 'Revisão: o caminho da água';

export function classroomQuestions(): QuestionDraft[] {
  const questions = [
    {
      kind: 'multiple',
      prompt: 'De onde pode vir a água captada para abastecer uma cidade?',
      choices: ['De rios, reservatórios ou poços', 'Das tubulações de esgoto', 'Das torneiras das casas', 'Apenas da água do mar'],
      correct: 0,
    },
    {
      kind: 'boolean',
      prompt: 'Tratar a água para consumo e tratar o esgoto são etapas com o mesmo objetivo.',
      choices: ['Verdadeiro', 'Falso'],
      correct: 1,
    },
    {
      kind: 'multiple',
      prompt: 'Qual ação ajuda a evitar desperdício de água na escola?',
      choices: ['Deixar a torneira aberta enquanto se ensaboa as mãos', 'Ignorar um vazamento no bebedouro', 'Avisar a equipe da escola sobre uma torneira que pinga', 'Usar água corrente para varrer o pátio'],
      correct: 2,
    },
  ] satisfies Pick<QuestionDraft, 'kind' | 'prompt' | 'choices' | 'correct'>[];

  return questions.map((question) => ({ ...question, topic: templateTopic(question.prompt), image: '', imageAlt: '', approved: true }));
}
