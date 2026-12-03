import test from 'node:test';
import assert from 'node:assert/strict';
import { searchResources } from '../features/content/resources.mjs';

test('Openverse preserva o crédito e a licença para a imagem selecionada', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ results: [{
    id: 'foto-1', title: 'Rio', creator: 'Autora', license: 'by', license_version: '4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    foreign_landing_url: 'https://example.com/rio', url: 'https://example.com/rio.jpg',
  }] }) });
  try {
    const [item] = await searchResources('openverse', 'rio');
    assert.equal(item.image, 'https://example.com/rio.jpg');
    assert.equal(item.attribution, 'Rio · Autora · BY 4.0');
    assert.equal(item.licenseUrl, 'https://creativecommons.org/licenses/by/4.0/');
  } finally {
    globalThis.fetch = original;
  }
});

test('falha da fonte retorna erro que permite manter o quiz atual', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('sem conexão'); };
  try {
    await assert.rejects(searchResources('nasa', 'earth'), { status: 502 });
    await assert.rejects(searchResources('fonte-desconhecida', 'earth'), { status: 400 });
  } finally {
    globalThis.fetch = original;
  }
});
