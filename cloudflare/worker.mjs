import { randomInt } from 'node:crypto';
import next from '../.open-next/worker.js';

export { LiveRoom } from './live-room.mjs';

function json(body, status) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    if (!/^\/api\/rooms(?:\/|$)/.test(path)) return next.fetch(request, env, ctx);

    try {
      const match = /^\/api\/rooms\/(\d{6})(?:\/(events|report))?\/?$/.exec(path);
      if (match) return await env.ROOMS.getByName(match[1]).fetch(request);
      if (request.method !== 'POST' || !/^\/api\/rooms\/?$/.test(path)) {
        return json({ error: 'Sala não encontrada.' }, 404);
      }
      const body = await request.json();
      if (body?.action === 'join') {
        if (typeof body.pin !== 'string' || !/^\d{6}$/.test(body.pin)) {
          return json({ error: 'O PIN precisa ter 6 números.' }, 400);
        }
        return await env.ROOMS.getByName(body.pin).fetch(request.url, {
          method: 'POST', headers: request.headers, body: JSON.stringify(body),
        });
      }
      if (body?.action !== 'create') return json({ error: 'Escolha criar ou entrar.' }, 400);

      for (let attempt = 0; attempt < 5; attempt++) {
        const pin = String(randomInt(100000, 1000000));
        const response = await env.ROOMS.getByName(pin).fetch(request.url, {
          method: 'POST', headers: request.headers, body: JSON.stringify({ ...body, pin }),
        });
        if (response.status !== 409) return response;
        await response.body?.cancel();
      }
      return json({ error: 'Não foi possível reservar um PIN. Tente novamente.' }, 503);
    } catch (error) {
      if (error instanceof SyntaxError) return json({ error: 'Envie dados válidos.' }, 400);
      console.error('Erro ao encaminhar chamada de sala:', error);
      return json({ error: 'Não foi possível concluir a operação.' }, 500);
    }
  },
};
