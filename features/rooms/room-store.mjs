import { randomInt, randomUUID } from 'node:crypto';
import { DomainError, text } from '../../lib/domain.mjs';
import { validateOptions } from '../wheel/rules.mjs';
import { chooseUnused, points, sanitizeSettings, validateQuestions } from '../quiz/rules.mjs';
import { availableTopics, questionTopic } from '../quiz/topics.mjs';

const topicColors = ['#ffd875', '#9ee2d3', '#b6cafa', '#ffb8a4', '#dfc0f5', '#bce291'];

export function makeRoomStore(database, transaction) {
  function activeRoom(conn, pin) {
    conn.prepare('DELETE FROM rooms WHERE expires_at IS NOT NULL AND expires_at<=?').run(Date.now());
    const room = conn.prepare('SELECT * FROM rooms WHERE pin=?').get(pin);
    if (!room || (room.expires_at && room.expires_at <= Date.now())) throw new DomainError('Sala não encontrada ou relatório expirado.', 404);
    return room;
  }

  function identity(conn, room, session) {
    if (room.host_session === session) return { role: 'host', id: null, nickname: 'Anfitrião' };
    const player = conn.prepare('SELECT id, nickname FROM participants WHERE pin=? AND session=?').get(room.pin, session);
    if (!player) throw new DomainError('Entre na sala para continuar.', 403);
    return { role: 'player', ...player };
  }

  function hostOnly(actor) { if (actor.role !== 'host') throw new DomainError('Somente o anfitrião pode fazer isso.', 403); }
  function parsed(room) { return JSON.parse(room.config); }
  function update(conn, pin, values) {
    const keys = Object.keys(values);
    const assignments = [...keys.map((key) => `${key}=?`), 'updated_at=?'].join(', ');
    const prior = conn.prepare('SELECT updated_at FROM rooms WHERE pin=?').get(pin);
    conn.prepare(`UPDATE rooms SET ${assignments} WHERE pin=?`).run(...keys.map((key) => values[key]), Math.max(Date.now(), (prior?.updated_at || 0) + 1), pin);
  }

  function createRoom(session, input, requestedPin) {
    const mode = input?.mode;
    if (!['wheel', 'quiz', 'wheel-quiz'].includes(mode)) throw new DomainError('Escolha uma atividade.');
    const studentWheel = mode === 'wheel' && input.optionSource === 'participants';
    const config = {
      studentWheel,
      speedScoring: mode !== 'wheel',
      options: mode === 'wheel' && !studentWheel ? validateOptions(input.options) : [],
      questions: mode !== 'wheel' ? validateQuestions(input.questions) : [],
      settings: sanitizeSettings(input.settings),
    };
    const title = text(input.title, 100);
    return transaction((conn) => {
      let pin = requestedPin;
      const existing = conn.prepare('SELECT 1 FROM rooms WHERE pin=?');
      if (pin) {
        conn.prepare('DELETE FROM rooms WHERE pin=? AND expires_at<=?').run(pin, Date.now());
        if (existing.get(pin)) throw new DomainError('PIN indisponível.', 409);
      } else {
        do { pin = String(randomInt(100000, 1000000)); } while (existing.get(pin));
      }
      const now = Date.now();
      conn.prepare('INSERT INTO rooms(pin,host_session,mode,title,config,created_at,updated_at) VALUES(?,?,?,?,?,?,?)')
        .run(pin, session, mode, title, JSON.stringify(config), now, now);
      return { pin };
    });
  }

  function joinRoom(pin, session, nickname) {
    return transaction((conn) => {
      const room = activeRoom(conn, pin);
      if (room.phase === 'ended') throw new DomainError('Esta atividade já terminou.');
      if (room.host_session === session) throw new DomainError('Você já é o anfitrião desta sala.');
      const existing = conn.prepare('SELECT id, nickname FROM participants WHERE pin=? AND session=?').get(pin, session);
      if (existing) return existing;
      const name = text(nickname, 30);
      if (conn.prepare('SELECT 1 FROM participants WHERE pin=? AND lower(nickname)=lower(?)').get(pin, name)) throw new DomainError('Esse apelido já está em uso.');
      const id = randomUUID();
      conn.prepare('INSERT INTO participants(id,pin,session,nickname,joined_at) VALUES(?,?,?,?,?)').run(id, pin, session, name, Date.now());
      update(conn, pin, {});
      return { id, nickname: name };
    });
  }

  function roster(conn, pin) {
    return conn.prepare('SELECT id,nickname FROM participants WHERE pin=? ORDER BY joined_at,rowid').all(pin);
  }

  function rosterOptions(participants) {
    return participants.map(({ id, nickname }, index) => ({ id, label: nickname, color: topicColors[index % topicColors.length] }));
  }

  function standings(conn, pin) {
    return conn.prepare(`
      WITH scores AS (
        SELECT p.id, p.nickname, COALESCE(SUM(a.base_points + a.speed_points + a.combo_points + a.round_points), 0) AS score
        FROM participants p LEFT JOIN answers a ON a.participant_id=p.id AND a.pin=p.pin AND a.correct IS NOT NULL
        WHERE p.pin=? GROUP BY p.id
      )
      SELECT *, RANK() OVER (ORDER BY score DESC) AS place FROM scores
      ORDER BY score DESC, nickname COLLATE NOCASE, id
    `).all(pin);
  }

  function roomState(pin, session) {
    const conn = database();
    const room = activeRoom(conn, pin);
    const actor = identity(conn, room, session);
    const config = parsed(room);
    const participants = roster(conn, pin);
    const drawingNames = config.studentWheel && room.opened_at && Date.now() < room.opened_at + 5200;
    const questionIndex = config.questions.findIndex((question) => question.id === room.current_id);
    const current = config.questions[questionIndex] || null;
    const used = JSON.parse(room.used);
    const quizWheel = room.mode === 'wheel-quiz' ? availableTopics(config.questions, used)
      .map(({ id, label }, index) => ({ id, label, color: topicColors[index % topicColors.length] })) : [];
    const question = current && (actor.role === 'host' || room.revealed) ? current : current && {
      id: current.id, kind: current.kind, prompt: current.prompt, choices: current.choices,
      image: current.image, imageAlt: current.imageAlt, source: current.source,
    };
    const mine = actor.id && current ? conn.prepare('SELECT choice,elapsed_ms,correct,base_points,speed_points,combo_points,round_points FROM answers WHERE pin=? AND participant_id=? AND question_id=?').get(pin, actor.id, current.id) : null;
    let answered = 0;
    let votes = null;
    if (current && room.revealed) {
      votes = current.choices.map(() => 0);
      for (const row of conn.prepare('SELECT choice, COUNT(*) AS n FROM answers WHERE pin=? AND question_id=? GROUP BY choice').all(pin, current.id)) {
        votes[row.choice] = row.n;
        answered += row.n;
      }
    } else if (current && actor.role === 'host') {
      answered = conn.prepare('SELECT COUNT(*) AS n FROM answers WHERE pin=? AND question_id=?').get(pin, current.id).n;
    }
    const showRanking = used.length > 0 && (room.phase === 'ended' || (current && room.revealed && config.rankingQuestion === current.id));
    return {
      answered, votes, roundSize: current && room.revealed ? config.roundSize ?? participants.length : participants.length,
      ranking: showRanking ? standings(conn, pin) : null,
      pin, title: room.title, mode: room.mode, phase: room.phase, role: actor.role,
      studentWheel: !!config.studentWheel,
      actorId: actor.id, participants, options: config.studentWheel ? (drawingNames ? config.options : rosterOptions(participants)) : room.mode === 'wheel-quiz' ? quizWheel : actor.role === 'host' ? config.options : [], question,
      topic: current && room.mode === 'wheel-quiz' ? questionTopic(current) : null,
      questionNumber: current ? questionIndex + 1 : null,
      currentResult: room.current_result, currentResultLabel: config.options.find((option) => option.id === room.current_result)?.label || null, openedAt: room.opened_at, deadline: room.deadline,
      revealed: !!room.revealed, bonusRound: !!room.bonus_round, usedCount: used.length,
      totalCount: config.questions.length, settings: config.settings, mine,
      expiresAt: room.expires_at, updatedAt: room.updated_at,
    };
  }

  function revealQuestion(conn, room, config) {
    const pin = room.pin;
    const question = config.questions.find((item) => item.id === room.current_id);
    const answers = conn.prepare('SELECT a.*, p.id AS player_id FROM answers a JOIN participants p ON p.id=a.participant_id WHERE a.pin=? AND a.question_id=? ORDER BY a.submitted_at').all(pin, question.id);
    for (const answer of answers) {
      const prior = conn.prepare('SELECT correct FROM answers WHERE pin=? AND participant_id=? AND correct IS NOT NULL ORDER BY submitted_at DESC').all(pin, answer.player_id);
      let streak = 0;
      for (const item of prior) { if (!item.correct) break; streak++; }
      const score = points(answer.choice === question.correct, streak, !!room.bonus_round, config.settings);
      const speed = score.base && config.speedScoring ? Math.round(20 * Math.max(0, 1 - answer.elapsed_ms / (room.deadline - room.opened_at))) : 0;
      conn.prepare('UPDATE answers SET correct=?,base_points=?,speed_points=?,combo_points=?,round_points=? WHERE id=?')
        .run(answer.choice === question.correct ? 1 : 0, score.base, speed, score.combo, score.round, answer.id);
    }
    config.roundSize = roster(conn, pin).length;
    update(conn, pin, { revealed: 1, config: JSON.stringify(config) });
  }

  function revealExpiredRounds(now = Date.now()) {
    const due = database().prepare("SELECT pin FROM rooms WHERE phase='question' AND revealed=0 AND deadline<=?").all(now);
    for (const { pin } of due) {
      transaction(conn => {
        const room = conn.prepare("SELECT * FROM rooms WHERE pin=? AND phase='question' AND revealed=0 AND deadline<=?").get(pin, now);
        if (room) revealQuestion(conn, room, parsed(room));
      });
    }
  }

  function act(pin, session, action, payload = {}) {
    return transaction((conn) => {
      const room = activeRoom(conn, pin);
      const actor = identity(conn, room, session);
      const config = parsed(room);
      const now = Date.now();
      if (action === 'answer') {
        if (actor.role !== 'player') throw new DomainError('O anfitrião não responde nesta sala.', 403);
        if (room.phase !== 'question' || room.revealed || now >= room.deadline) throw new DomainError('O tempo de resposta terminou.');
        const current = config.questions.find((question) => question.id === room.current_id);
        const choice = Number(payload.choice);
        if (!current || !Number.isInteger(choice) || choice < 0 || choice >= current.choices.length) throw new DomainError('Escolha uma alternativa válida.');
        if (conn.prepare('SELECT 1 FROM answers WHERE pin=? AND participant_id=? AND question_id=?').get(pin, actor.id, current.id)) throw new DomainError('Resposta já registrada.');
        conn.prepare('INSERT INTO answers(id,pin,participant_id,question_id,choice,elapsed_ms,submitted_at) VALUES(?,?,?,?,?,?,?)')
          .run(randomUUID(), pin, actor.id, current.id, choice, Math.max(0, now - room.opened_at), now);
        update(conn, pin, {});
        return { recorded: true };
      }
      hostOnly(actor);
      if (room.phase === 'ended') throw new DomainError('A atividade já terminou.');
      if (action === 'show-ranking' || action === 'hide-ranking') {
        if (room.phase !== 'question' || !room.revealed || room.current_id !== payload.questionId) throw new DomainError('Mostre o resultado desta pergunta primeiro.');
        config.rankingQuestion = action === 'show-ranking' ? room.current_id : null;
        update(conn, pin, { config: JSON.stringify(config) });
        return { ok: true };
      }
      if (action === 'spin') {
        if (room.mode !== 'wheel') throw new DomainError('Esta sala não usa a roleta livre.');
        if (config.studentWheel) {
          if (room.opened_at && now < room.opened_at + 5200) throw new DomainError('Aguarde o fim do giro.');
          config.options = rosterOptions(roster(conn, pin));
          if (!config.options.length) throw new DomainError('Aguarde pelo menos um aluno entrar na sala.');
          const chosen = config.options[randomInt(config.options.length)];
          update(conn, pin, { phase: 'result', config: JSON.stringify(config), current_result: chosen.id, opened_at: now });
          return { result: chosen.label };
        }
        const chosen = config.options[randomInt(config.options.length)];
        update(conn, pin, { phase: 'result', current_result: chosen.id });
        return { result: chosen.label };
      }
      if (action === 'draw-topic') {
        if (room.mode !== 'wheel-quiz') throw new DomainError('Esta sala não tem roleta de temas.');
        if (room.phase === 'topic') return { topicId: room.current_result };
        if (room.phase === 'question' && !room.revealed) throw new DomainError('Mostre a resposta antes de sortear outro tema.');
        const topics = availableTopics(config.questions, JSON.parse(room.used));
        if (!topics.length) throw new DomainError('Todas as perguntas já foram usadas.');
        const topic = topics[randomInt(topics.length)];
        update(conn, pin, { phase: 'topic', current_id: null, current_result: topic.id, opened_at: now, deadline: null, revealed: 0, bonus_round: 0 });
        return { topicId: topic.id };
      }
      if (action === 'next') {
        if (room.mode === 'wheel') throw new DomainError('Esta sala não tem perguntas.');
        if (room.phase === 'question' && !room.revealed) throw new DomainError('Libere o gabarito antes de avançar.');
        const used = JSON.parse(room.used);
        let id;
        if (room.mode === 'wheel-quiz') {
          const topics = availableTopics(config.questions, used);
          const topic = room.phase === 'topic' ? topics.find(item => item.id === room.current_result)
            : topics.length ? topics[randomInt(topics.length)] : null;
          if (topic) id = chooseUnused(topic.questions, []);
        } else {
          id = config.questions.find(question => !used.includes(question.id))?.id;
        }
        if (!id) throw new DomainError('Todas as perguntas já foram usadas.');
        const bonusRound = config.settings.bonusRound && (used.length + 1) % 3 === 0;
        update(conn, pin, { phase: 'question', current_id: id, current_result: null, opened_at: now, deadline: now + config.settings.duration * 1000, revealed: 0, bonus_round: bonusRound ? 1 : 0, used: JSON.stringify([...used, id]) });
        return { questionId: id };
      }
      if (action === 'reveal') {
        if (room.phase !== 'question' || (payload.questionId && payload.questionId !== room.current_id)) throw new DomainError('Esta pergunta já mudou.');
        if (room.revealed) return { revealed: true };
        revealQuestion(conn, room, config);
        return { revealed: true };
      }
      if (action === 'end') {
        if (room.phase === 'question' && !room.revealed) throw new DomainError('Libere o gabarito antes de encerrar.');
        const expiry = now + 7 * 24 * 60 * 60 * 1000;
        update(conn, pin, { phase: 'ended', ended_at: now, expires_at: expiry, revealed: 1 });
        return { expiresAt: expiry };
      }
      throw new DomainError('Ação desconhecida.');
    });
  }

  function report(pin, session) {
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

  return { createRoom, joinRoom, roomState, act, revealExpiredRounds, report };
}
