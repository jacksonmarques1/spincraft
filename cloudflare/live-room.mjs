import { DurableObject } from 'cloudflare:workers';
import initialSchema from '../migrations/001_initial.sql';
import speedPoints from '../migrations/002_speed_points.sql';
import { makeRoomStore } from '../features/rooms/room-store.mjs';
import { DomainError } from '../lib/domain.mjs';

const migrations = [[1, initialSchema], [2, speedPoints]];
const sessionLifetime = 30 * 24 * 60 * 60;

function json(body, status = 200, cookie) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (cookie) headers.set('Set-Cookie', cookie);
  return Response.json(body, { status, headers });
}

function roomSession(request) {
  return /(?:^|;\s*)spincraft_session=([0-9a-f-]{36})(?:;|$)/i.exec(request.headers.get('Cookie') || '')?.[1] || '';
}

function sessionCookie(session, url) {
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return `spincraft_session=${session}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${sessionLifetime}${secure}`;
}

export class LiveRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const { storage } = ctx;
    const query = (sql, values) => storage.sql.exec(sql, ...values);
    const database = {
      prepare: (sql) => ({
        get: (...values) => query(sql, values).toArray()[0],
        all: (...values) => query(sql, values).toArray(),
        run: (...values) => { query(sql, values).toArray(); },
      }),
    };
    this.rooms = makeRoomStore(() => database, (work) => storage.transactionSync(() => work(database)));
    this.storage = storage;
  }

  initialize() {
    if (this.initialized) return;
    const { storage } = this;
    storage.transactionSync(() => {
      storage.sql.exec('CREATE TABLE IF NOT EXISTS room_schema (version INTEGER PRIMARY KEY)');
      for (const [version, sql] of migrations) {
        if (storage.sql.exec('SELECT 1 FROM room_schema WHERE version=?', version).toArray().length) continue;
        storage.sql.exec(sql);
        storage.sql.exec('INSERT INTO room_schema VALUES (?)', version);
      }
    });
    this.initialized = true;
  }

  notify() {
    for (const socket of this.ctx.getWebSockets()) {
      if (socket.readyState === WebSocket.OPEN) socket.send('room:changed');
    }
  }

  async fetch(request) {
    try {
      const url = new URL(request.url);
      const parts = /^\/api\/rooms\/(\d{6})(?:\/(events|report))?\/?$/.exec(url.pathname);
      let session = roomSession(request);
      if (!parts && request.method === 'POST') {
        const body = await request.json();
        if (!body || !/^\d{6}$/.test(body.pin)) return json({ error: 'PIN inválido.' }, 400);
        session ||= crypto.randomUUID();
        this.initialize();
        if (body.action === 'create') {
          return json(this.rooms.createRoom(session, body, body.pin), 201, sessionCookie(session, url));
        }
        const joined = this.rooms.joinRoom(body.pin, session, body.nickname);
        this.notify();
        return json({ pin: body.pin, ...joined }, 200, sessionCookie(session, url));
      }

      if (!parts) return json({ error: 'Sala não encontrada.' }, 404);
      if (!session) return json({ error: 'Entre na sala para continuar.' }, 403);
      this.initialize();
      const [, pin, endpoint] = parts;

      if (request.method === 'GET' && endpoint === 'events') {
        if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
          return json({ error: 'Conexão WebSocket esperada.' }, 426);
        }
        this.rooms.roomState(pin, session);
        const pair = new WebSocketPair();
        this.ctx.acceptWebSocket(pair[1]);
        return new Response(null, { status: 101, webSocket: pair[0] });
      }

      if (request.method === 'GET' && endpoint === 'report') return json(this.rooms.report(pin, session));
      if (request.method === 'GET' && !endpoint) {
        const state = this.rooms.roomState(pin, session);
        const joinUrl = state.role === 'host' && state.phase !== 'ended' ? new URL('/entrar', url) : null;
        joinUrl?.searchParams.set('pin', pin);
        return json({ ...state, joinUrl: joinUrl?.href ?? null, realtime: 'websocket' });
      }
      if (request.method === 'POST' && !endpoint) {
        const body = await request.json();
        if (!body || typeof body.action !== 'string') return json({ error: 'Ação inválida.' }, 400);
        const result = this.rooms.act(pin, session, body.action, body);
        if (body.action === 'next') await this.storage.setAlarm(this.rooms.roomState(pin, session).deadline);
        if (body.action === 'end') await this.storage.setAlarm(result.expiresAt);
        this.notify();
        return json(result);
      }
      return json({ error: 'Método não permitido.' }, 405);
    } catch (error) {
      if (error instanceof DomainError) return json({ error: error.message }, error.status);
      if (error instanceof SyntaxError) return json({ error: 'Envie dados válidos.' }, 400);
      console.error('Erro em sala:', error);
      return json({ error: 'Não foi possível concluir a operação.' }, 500);
    }
  }

  async alarm() {
    this.initialize();
    this.storage.sql.exec('DELETE FROM rooms WHERE expires_at<=?', Date.now());
    this.rooms.revealExpiredRounds();
    this.notify();
  }

  webSocketClose(socket, code, reason) { socket.close(code, reason); }
}
