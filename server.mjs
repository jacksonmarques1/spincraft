import { createServer } from 'node:http';
import next from 'next';
import { database, revealExpiredRounds, roomState } from './features/rooms/store.mjs';

let Server;
try { ({ Server } = await import('socket.io')); }
catch {
  console.error('Socket.IO ainda não está instalado. Execute: npm.cmd install socket.io');
  process.exit(1);
}

if (process.argv.includes('--production')) process.env.NODE_ENV = 'production';
const dev = process.env.NODE_ENV !== 'production';
const port = Number(process.env.PORT || 3000);
const app = next({ dev, hostname: '0.0.0.0', port });
await app.prepare();
database();
const httpServer = createServer((request, response) => app.getRequestHandler()(request, response));
const io = new Server(httpServer, { serveClient: true, cors: { origin: false } });

io.on('connection', (socket) => {
  socket.on('room:join', (pin, acknowledge) => {
    try {
      if (typeof pin !== 'string' || !/^\d{6}$/.test(pin)) throw new Error('PIN inválido.');
      const session = /(?:^|;\s*)spincraft_session=([^;]+)/.exec(socket.handshake.headers.cookie || '')?.[1] || '';
      roomState(pin, decodeURIComponent(session));
      socket.join(pin);
      acknowledge?.({ ok: true });
    } catch { acknowledge?.({ ok: false }); }
  });
});

const lastUpdates = new Map();
setInterval(() => {
  revealExpiredRounds();
  database().prepare('DELETE FROM rooms WHERE expires_at IS NOT NULL AND expires_at<=?').run(Date.now());
  const rows = database().prepare('SELECT pin, updated_at FROM rooms').all();
  for (const row of rows) {
    const before = lastUpdates.get(row.pin);
    if (before && before !== row.updated_at) io.to(row.pin).emit('room:changed');
    lastUpdates.set(row.pin, row.updated_at);
  }
}, 700).unref();

httpServer.listen(port, '0.0.0.0', () => console.log(`Spincraft em http://localhost:${port}`));
