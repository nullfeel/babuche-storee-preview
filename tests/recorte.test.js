import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autoMask } from '../recorte-core.js';

// folha branca com dois pés escuros separados e uma sujeirinha
const W = 220, H = 140;
function foto() {
  const d = new Uint8ClampedArray(W * H * 4).fill(255);
  const ret = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) d.set([200, 60, 120, 255], (j * W + i) * 4); };
  ret(20, 30, 70, 80); ret(120, 35, 60, 80); ret(200, 10, 8, 8);
  return d;
}
const em = (m, x, y) => m[y * W + x];

test('foto do modelo: ficam os dois pés e sai a sujeira', () => {
  const m = autoMask(foto(), W, H, 40, 0.25).mask;
  assert.equal(em(m, 50, 70), 1); assert.equal(em(m, 150, 70), 1); assert.equal(em(m, 203, 13), 0); assert.equal(em(m, 105, 70), 0);
});
test('boton continua com o maior pedaço só', () => {
  const m = autoMask(foto(), W, H, 40).mask;
  assert.equal(em(m, 50, 70), 1); assert.equal(em(m, 150, 70), 0);
});
