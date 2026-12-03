import { networkInterfaces } from 'node:os';

export function classroomOrigin(request: Request) {
  const internal = new URL(request.url);
  const host = request.headers.get('host') || internal.host;
  const protocol = request.headers.get('x-forwarded-proto') === 'https' ? 'https:' : internal.protocol;
  return new URL(protocol + '//' + host);
}

export function isLocalClassroom(host: string) {
  return /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(host);
}

export function classroomJoinUrl(origin: URL, pin: string) {
  const url = new URL('/entrar', origin);
  if (['127.0.0.1', 'localhost', '[::1]', '0.0.0.0'].includes(url.hostname)) {
    const address = Object.values(networkInterfaces()).flat().find(entry =>
      entry?.family === 'IPv4' && !entry.internal && isLocalClassroom(entry.address));
    if (!address) return null;
    url.hostname = address.address;
  }
  url.searchParams.set('pin', pin);
  return url.toString();
}
