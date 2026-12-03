import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRoom, joinRoom, roomState, act, revealExpiredRounds } from '../features/rooms/store.mjs';
import { report } from '../features/reports/report.mjs';

const wheel = { title: 'Sorteio', mode: 'wheel', options: [{ label: 'Azul', color: '#2845aa' }, { label: 'Sol', color: '#ffbb33' }] };

test('sorteio da turma usa os alunos inscritos e preserva as fatias durante cada giro', () => {
  const host = randomUUID(), first = randomUUID(), second = randomUUID();
  const { pin } = createRoom(host, { mode: 'wheel', optionSource: 'participants', title: 'Turma' });
  assert.throws(() => roomState(pin, first), { status: 403 });
  assert.throws(() => act(pin, host, 'spin'), /aluno/);
  joinRoom(pin, first, 'Ana');
  assert.equal(act(pin, host, 'spin').result, 'Ana');
  const initial = roomState(pin, first);
  joinRoom(pin, second, 'Beto');
  const joined = roomState(pin, second);
  assert.deepEqual(joined.options, initial.options);
  assert.equal(joined.participants.length, 2);
  assert.equal(joined.currentResultLabel, 'Ana');
  assert.throws(() => act(pin, second, 'spin'), { status: 403 });
  assert.throws(() => act(pin, host, 'spin'), /fim do giro/);
  const realNow = Date.now;
  Date.now = () => initial.openedAt + 6000;
  try {
    act(pin, host, 'spin');
    assert.deepEqual(roomState(pin, first).options.map(entry => entry.label), ['Ana', 'Beto']);
  } finally { Date.now = realNow; }
});
const quiz = { title: 'Perguntas', mode: 'wheel-quiz', settings: { combo: true, bonusRound: true, duration: 30 }, questions: [
  { topic: 'Adição', prompt: 'Quanto é 2 + 2?', kind: 'multiple', choices: ['3', '4'], correct: 1 },
  { topic: 'Geografia', prompt: 'A Terra é redonda?', kind: 'boolean', correct: 0 },
] };

test('PIN e reconexão preservam o papel do participante', () => {
  const host = randomUUID(), player = randomUUID();
  const { pin } = createRoom(host, wheel);
  joinRoom(pin, player, 'Ana');
  assert.equal(roomState(pin, player).role, 'player');
  assert.equal(joinRoom(pin, player, 'Outro nome').nickname, 'Ana');
  assert.throws(() => act(pin, player, 'spin'), { status: 403 });
  assert.equal(act(pin, host, 'spin').result.length > 0, true);
  assert.equal(roomState(pin, player).role, 'player');
});

test('quiz bloqueia gabarito precoce, duplicidade e repetição', () => {
  const host = randomUUID(), player = randomUUID();
  const { pin } = createRoom(host, quiz);
  joinRoom(pin, player, 'Bia');
  const initial = roomState(pin, host);
  assert.deepEqual(initial.options.map(option => option.label), ['Adição', 'Geografia']);
  const { topicId } = act(pin, host, 'draw-topic');
  assert.equal(act(pin, host, 'draw-topic').topicId, topicId);
  const draw = roomState(pin, player);
  assert.equal(draw.phase, 'topic');
  assert.equal(draw.question, null);
  assert.equal(draw.deadline, null);
  assert.equal(draw.currentResult, topicId);
  act(pin, host, 'next');
  const first = roomState(pin, player);
  assert.equal(first.topic, initial.options.find(option => option.id === topicId).label);
  assert.equal(first.topic, quiz.questions[first.questionNumber - 1].topic);
  assert.equal(first.options.length, 1);
  assert.equal('correct' in first.question, false);
  act(pin, player, 'answer', { choice: 1 });
  assert.throws(() => act(pin, player, 'answer', { choice: 1 }), /já registrada/);
  assert.throws(() => act(pin, host, 'next'), /gabarito/);
  act(pin, host, 'reveal');
  assert.equal(typeof roomState(pin, player).question.correct, 'number');
  act(pin, host, 'next');
  const second = roomState(pin, player);
  assert.notEqual(second.question.id, first.question.id);
  assert.equal(second.topic, quiz.questions[second.questionNumber - 1].topic);
  assert.notEqual(second.topic, first.topic);
  act(pin, host, 'reveal');
  assert.throws(() => act(pin, host, 'next'), /já foram usadas/);
  act(pin, host, 'end');
  assert.throws(() => act(pin, player, 'answer', { choice: 0 }), /terminou/);
  assert.equal(report(pin, player).participants.length, 1);
  assert.equal(report(pin, host).participants.length, 1);
});

test('relatório só abre após encerramento e somente para membros', () => {
  const host = randomUUID(), stranger = randomUUID();
  const { pin } = createRoom(host, quiz);
  assert.throws(() => report(pin, host), /após o encerramento/);
  act(pin, host, 'end');
  assert.throws(() => report(pin, stranger), { status: 403 });
  assert.ok(report(pin, host).expiresAt > Date.now());
});

test('combo e rodada bônus ficam separados dos pontos básicos', () => {
  const host = randomUUID(), player = randomUUID();
  const questions = [1,2,3].map((number) => ({ prompt:`Pergunta ${number}`, kind:'boolean', correct:0 }));
  const { pin } = createRoom(host, { title:'Pontuação', mode:'quiz', questions, settings:{combo:true,bonusRound:true,duration:30} });
  joinRoom(pin, player, 'Caio');
  for (let index=0; index<3; index++) {
    act(pin, host, 'next');
    assert.equal(roomState(pin, player).bonusRound, index === 2);
    act(pin, player, 'answer', {choice:0});
    act(pin, host, 'reveal');
  }
  act(pin, host, 'end');
  const person = report(pin, host).participants[0];
  assert.equal(person.basePoints,300);
  assert.equal(person.bonusPoints - person.answers.reduce((sum, answer) => sum + answer.speedPoints, 0),110);
  assert.deepEqual(person.answers.map((answer) => answer.roundPoints),[0,0,50]);
});

test('votos fechados, rapidez e ranking compartilhado por rodada', () => {
  const host = randomUUID(), ana = randomUUID(), bia = randomUUID(), caio = randomUUID();
  const { pin } = createRoom(host, { ...quiz, mode: 'quiz' });
  for (const [session, name] of [[ana, 'Ana'], [bia, 'Bia'], [caio, 'Caio']]) joinRoom(pin, session, name);
  act(pin, host, 'next');
  const { openedAt, question } = roomState(pin, host);
  const realNow = Date.now;
  Date.now = () => openedAt + 6000;
  try {
    act(pin, ana, 'answer', {choice: 1});
    act(pin, bia, 'answer', {choice: 0});
    assert.equal(roomState(pin, host).answered, 2);
    assert.equal(roomState(pin, ana).votes, null);
    assert.equal(roomState(pin, host).ranking, null);
    assert.throws(() => act(pin, host, 'show-ranking', {questionId: question.id}));
    act(pin, host, 'reveal');
    joinRoom(pin, randomUUID(), 'Dani');
    const result = roomState(pin, ana);
    assert.deepEqual(result.votes, [1,1]);
    assert.equal(result.roundSize, 3);
    assert.equal(result.mine.speed_points, 16);
    assert.throws(() => act(pin, ana, 'show-ranking', {questionId: question.id}), {status: 403});
    act(pin, host, 'show-ranking', {questionId: question.id});
    assert.deepEqual(roomState(pin, bia).ranking.map(p => [p.place,p.score]), [[1,116],[2,0],[2,0],[2,0]]);
    act(pin, host, 'hide-ranking', {questionId: question.id});
    assert.equal(roomState(pin, bia).ranking, null);
    act(pin, host, 'next');
    assert.equal(roomState(pin, host).answered, 0);
    act(pin, host, 'reveal');
    assert.deepEqual(roomState(pin, ana).votes, [0,0]);
    assert.throws(() => act(pin, host, 'show-ranking', {questionId: question.id}));
    act(pin, host, 'end');
    assert.equal(roomState(pin, caio).ranking[0].nickname, 'Ana');
    assert.equal(report(pin, ana).participants[0].bonusPoints, 16);
  } finally { Date.now = realNow; }
});

test('resposta após o prazo é recusada pelo servidor', () => {
  const host = randomUUID(), player = randomUUID();
  const { pin } = createRoom(host, quiz);
  joinRoom(pin, player, 'Dani');
  act(pin, host, 'next');
  const realNow = Date.now;
  const expired = roomState(pin, host).deadline + 1;
  Date.now = () => expired;
  try { assert.throws(() => act(pin, player, 'answer', {choice:0}), /tempo de resposta/); }
  finally { Date.now = realNow; }
});

test('o prazo revela o gabarito uma vez e mantém a próxima pergunta fechada', () => {
  const host = randomUUID(), player = randomUUID();
  const {pin} = createRoom(host, {...quiz, mode:'quiz'});
  joinRoom(pin, player, 'Lu');
  const {questionId} = act(pin, host, 'next');
  const {deadline} = roomState(pin, host);
  act(pin, player, 'answer', {choice:1});
  revealExpiredRounds(deadline - 1);
  assert.equal(roomState(pin, player).revealed, false);
  revealExpiredRounds(deadline);
  const result = roomState(pin, player);
  assert.deepEqual(result.votes, [0,1]);
  assert.equal(result.mine.correct, 1);
  revealExpiredRounds(deadline);
  act(pin, host, 'reveal', {questionId});
  assert.deepEqual(roomState(pin, player).mine, result.mine);
  act(pin, host, 'next');
  assert.throws(() => act(pin, host, 'reveal', {questionId}), /mudou/);
  assert.equal(roomState(pin, player).revealed, false);
});

test('relatório convidado expira após sete dias', () => {
  const host = randomUUID();
  const { pin } = createRoom(host, wheel);
  const { expiresAt } = act(pin, host, 'end');
  const realNow = Date.now;
  Date.now = () => expiresAt + 1;
  try { assert.throws(() => report(pin, host), { status:404 }); }
  finally { Date.now = realNow; }
});

test('perguntas do mesmo tema compartilham uma fatia até o tema esgotar', () => {
  const host = randomUUID();
  const { pin } = createRoom(host, { ...quiz, questions: [
    { ...quiz.questions[0], topic: 'Frações' }, { ...quiz.questions[1], topic: ' frações ' },
  ] });
  for (let index = 0; index < 2; index++) {
    assert.equal(roomState(pin, host).options.length, 1);
    assert.equal(act(pin, host, 'draw-topic').topicId, 'frações');
    act(pin, host, 'next');
    assert.equal(roomState(pin, host).topic.toLowerCase(), 'frações');
    act(pin, host, 'reveal');
  }
  assert.equal(roomState(pin, host).options.length, 0);
  assert.throws(() => act(pin, host, 'draw-topic'), /já foram usadas/);
});
