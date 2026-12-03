import { DomainError } from '../../lib/domain.mjs';
import { database, roomState } from '../rooms/store.mjs';

export function report(pin, session) {
  const actor = roomState(pin, session);
  if (actor.phase !== 'ended') throw new DomainError('O relatório fica disponível após o encerramento.');
  const conn = database();
  const room = conn.prepare('SELECT title,config FROM rooms WHERE pin=?').get(pin);
  const config = JSON.parse(room.config);
  const players = conn.prepare('SELECT id,nickname FROM participants WHERE pin=? ORDER BY joined_at').all(pin)
    .filter((player) => actor.role === 'host' || player.id === actor.actorId);
  const rows = conn.prepare('SELECT * FROM answers WHERE pin=? ORDER BY submitted_at').all(pin);
  return { title: room.title, expiresAt: actor.expiresAt, participants: players.map((player) => {
    const answers = rows.filter((answer) => answer.participant_id === player.id).map((answer) => {
      const question = config.questions.find((item) => item.id === answer.question_id);
      return { prompt: question?.prompt || 'Pergunta removida', choice: question?.choices[answer.choice], correctChoice: question?.choices[question.correct], correct: !!answer.correct, elapsedMs: answer.elapsed_ms, basePoints: answer.base_points, speedPoints: answer.speed_points, comboPoints: answer.combo_points, roundPoints: answer.round_points };
    });
    return { nickname: player.nickname, answers, basePoints: answers.reduce((sum, answer) => sum + answer.basePoints, 0), bonusPoints: answers.reduce((sum, answer) => sum + answer.speedPoints + answer.comboPoints + answer.roundPoints, 0), review: answers.filter((answer) => !answer.correct).map((answer) => answer.prompt) };
  }) };
}
