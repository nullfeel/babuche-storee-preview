import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tingir } from '../foto-pedido.js';

test('tinge igual ao filtro do site: cinza × .7 + .34, vezes a cor', () => {
  const px = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255, 128, 128, 128, 0]);
  tingir(px, '#FF8000');
  assert.deepEqual([...px.slice(0, 4)], [255, 128, 0, 255]); // branco: v=1 → a própria cor
  assert.deepEqual([...px.slice(4, 8)], [87, 44, 0, 255]); // preto: piso .34
  assert.equal(px[11], 0); // transparente continua transparente
});
