import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const socketIoRequire = createRequire(require.resolve('socket.io'));
const engineIoRequire = createRequire(socketIoRequire.resolve('engine.io'));
const WebSocket = engineIoRequire('ws');

const base = process.env.SPINCRAFT_BASE_URL || 'http://127.0.0.1:8794';
async function api(path, body, cookie = '', expected = 200) {
  const response = await fetch(new URL(path, base), {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json();
  assert.equal(response.status, expected, JSON.stringify(data));
  return { ...data, cookie: response.headers.get('set-cookie')?.split(';')[0] || cookie };
}

const host = await api('/api/rooms', {
  action: 'create', mode: 'quiz', title: 'Teste de sala',
  questions: [{ kind: 'multiple', prompt: 'Qual é a capital do Amazonas?', choices: ['Manaus', 'Belém'], correct: 0 }],
  settings: { duration: 10 },
}, '', 201);
const path = '/api/rooms/' + host.pin;
const player = await api('/api/rooms', { action: 'join', pin: host.pin, nickname: 'Participante' });
const hostState = await api(path, null, host.cookie);
assert.equal(hostState.joinUrl, new URL('/entrar?pin=' + host.pin, base).href);
assert.equal(hostState.realtime, 'websocket');

const events = new URL(path + '/events', base);
events.protocol = events.protocol === 'https:' ? 'wss:' : 'ws:';
let ws;
async function nextEvent(signal) {
  const [message] = await once(ws, 'message', { signal });
  assert.equal(message.toString(), 'room:changed');
}

try {
  ws = new WebSocket(events, { headers: { Cookie: player.cookie }, handshakeTimeout: 8000 });
  await once(ws, 'open', { signal: AbortSignal.timeout(10000) });
  await Promise.all([nextEvent(AbortSignal.timeout(6000)), api(path, { action: 'next' }, host.cookie)]);
  const participantState = await api(path, null, player.cookie);
  assert.equal(participantState.question.correct, undefined);

  await Promise.all([nextEvent(AbortSignal.timeout(6000)), api(path, { action: 'answer', choice: 0 }, player.cookie)]);
  const duplicate = await api(path, { action: 'answer', choice: 0 }, player.cookie, 400);
  assert.equal(duplicate.error, 'Resposta já registrada.');

  await nextEvent(AbortSignal.timeout(20000));
  const afterDeadline = await api(path, null, player.cookie);
  assert.equal(afterDeadline.revealed, true);
  assert.equal(afterDeadline.mine.correct, 1);
  assert.deepEqual(afterDeadline.votes, [1, 0]);
  await api(path, { action: 'end' }, host.cookie);
  const report = await api(path + '/report', null, player.cookie);
  assert.equal(report.participants[0].basePoints, 100);
} finally {
  ws?.close();
}
console.log('Sala, convite, voto, WebSocket, prazo e relatório verificados.');
