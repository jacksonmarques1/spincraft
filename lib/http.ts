import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { classroomOrigin, isLocalClassroom } from './classroom-address';

export function session(request: NextRequest) {
  return request.cookies.get('spincraft_session')?.value || randomUUID();
}

export function json(value: unknown, status = 200, sessionId?: string, request?: NextRequest) {
  const response = Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
  const origin = request && classroomOrigin(request);
  const localHttp = origin?.protocol === 'http:' && isLocalClassroom(origin.hostname);
  if (sessionId) response.headers.set('Set-Cookie', `spincraft_session=${sessionId}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000${process.env.NODE_ENV === 'production' && !localHttp ? '; Secure' : ''}`);
  return response;
}

export function errorResponse(error: unknown) {
  const issue = error as { message?: string; status?: number };
  const status = typeof issue.status === 'number' ? issue.status : 500;
  return json({ error: status === 500 ? 'Não foi possível concluir a operação.' : issue.message }, status);
}
