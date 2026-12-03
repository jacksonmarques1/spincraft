import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { createRoom, joinRoom } from '@/features/rooms/store.mjs';
import { errorResponse, json } from '@/lib/http';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const sessionId = request.cookies.get('spincraft_session')?.value || randomUUID();
    if (body.action === 'create') return json(createRoom(sessionId, body), 201, sessionId, request);
    if (body.action === 'join') {
      if (!/^\d{6}$/.test(body.pin)) return json({ error: 'O PIN precisa ter 6 números.' }, 400);
      return json({ pin: body.pin, ...joinRoom(body.pin, sessionId, body.nickname) }, 200, sessionId, request);
    }
    return json({ error: 'Escolha criar ou entrar.' }, 400);
  } catch (error) { return errorResponse(error); }
}
