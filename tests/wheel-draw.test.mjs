import test from 'node:test';
import assert from 'node:assert/strict';
import { drawIndex } from '../features/wheel/draw.ts';

test('sorteia somente índices válidos e inclui os extremos', () => {
  assert.equal(drawIndex(2, () => 0), 0);
  assert.equal(drawIndex(2, () => 0xffff_ffff), 1);
  assert.equal(drawIndex(16, () => 15), 15);
});

test('descarta valores que introduziriam viés no sorteio', () => {
  const values = [0xffff_ffff, 7];
  assert.equal(drawIndex(3, () => values.shift()), 1);
  assert.equal(values.length, 0);
});

test('exige de duas a dezesseis opções', () => {
  assert.throws(() => drawIndex(1), RangeError);
  assert.throws(() => drawIndex(17), RangeError);
  assert.throws(() => drawIndex(2.5), RangeError);
});
