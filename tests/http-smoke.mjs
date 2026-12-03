import assert from 'node:assert/strict';

const base = process.env.SPINCRAFT_BASE_URL || 'http://localhost:3100';
async function call(path, method = 'GET', body, cookie = '') {
  const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', cookie }, body: body ? JSON.stringify(body) : undefined });
  return { status: response.status, body: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] || cookie };
}

const config = { action:'create', mode:'quiz', title:'Teste HTTP', questions:[{ kind:'multiple', prompt:'Capital do Brasil?', choices:['Brasília','Manaus'], correct:0 }], settings:{combo:true,duration:30} };
const created = await call('/api/rooms','POST',config);
assert.equal(created.status,201);
const pin = created.body.pin;
const joined = await call('/api/rooms','POST',{action:'join',pin,nickname:'Estudante'});
assert.equal(joined.status,200);
assert.equal((await call(`/api/rooms/${pin}`,'GET',undefined,joined.cookie)).body.role,'player');
assert.equal((await call(`/api/rooms/${pin}`,'POST',{action:'next'},joined.cookie)).status,403);
assert.equal((await call(`/api/rooms/${pin}`,'POST',{action:'next'},created.cookie)).status,200);
const state = await call(`/api/rooms/${pin}`,'GET',undefined,joined.cookie);
assert.equal('correct' in state.body.question,false);
assert.equal((await call(`/api/rooms/${pin}`,'POST',{action:'answer',choice:0},joined.cookie)).status,200);
assert.equal((await call(`/api/rooms/${pin}`,'POST',{action:'answer',choice:0},joined.cookie)).status,400);
assert.equal((await call(`/api/rooms/${pin}`,'POST',{action:'end'},created.cookie)).status,400);
assert.equal((await call(`/api/rooms/${pin}`,'POST',{action:'reveal'},created.cookie)).status,200);
assert.equal((await call(`/api/rooms/${pin}`,'POST',{action:'end'},created.cookie)).status,200);
const report = await call(`/api/rooms/${pin}/report`,'GET',undefined,joined.cookie);
assert.equal(report.status,200);
assert.equal(report.body.participants[0].basePoints,100);
assert.equal((await call(`/api/rooms/${pin}/report`)).status,403);
console.log('Fluxo HTTP completo passou:',pin);
