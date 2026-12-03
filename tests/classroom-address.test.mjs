import assert from 'node:assert/strict';
import test from 'node:test';
import { classroomOrigin, classroomJoinUrl } from '../lib/classroom-address.ts';

test('convite público usa HTTPS e omite a porta interna do contêiner', () => {
  const request = new Request('http://0.0.0.0:3000/api/rooms/123456', {
    headers: { host: 'sprincraft.online', 'x-forwarded-proto': 'https' },
  });
  assert.equal(classroomJoinUrl(classroomOrigin(request), '123456'), 'https://sprincraft.online/entrar?pin=123456');
});

test('convite preserva a porta explícita do endereço de acesso', () => {
  const request = new Request('http://0.0.0.0:3000/api/rooms/123456', {
    headers: { host: '192.168.1.2:3100' },
  });
  assert.equal(classroomJoinUrl(classroomOrigin(request), '123456'), 'http://192.168.1.2:3100/entrar?pin=123456');
});
