import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { escalas, furosDoNome } from '../arrumar.js';
import { ordemFuros, ladoDe } from '../carrinho.js';

const m = JSON.parse(readFileSync(new URL('../data/catalogo.json', import.meta.url))).modelos[0];
const P = m.furos.map((f, i) => ({ i, x: f.x * 1000, y: f.y * 1000 / m.aspecto, r: 42 * f.s, lado: ladoDe(f, m.divisa) }));
const d = (a, b) => Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y);

test('3 botons por pé ficam espalhados, sem encostar', () => {
  const seis = ordemFuros(m.furos, m.divisa).slice(0, 6);
  assert.equal(seis.filter(k => P[k].lado === 0).length, 3);
  for (const a of seis) for (const b of seis) if (a < b && P[a].lado === P[b].lado) assert.ok(d(a, b) >= (P[a].r + P[b].r) * .95, `${a} e ${b} encostam`);
});
test('boton só diminui quando o vizinho está ocupado', () => {
  assert.deepEqual(escalas(P, [13]), { 13: 1 });
  const e = escalas(P, [13, 17]);
  assert.ok(e[13] < 1 && e[13] >= .6);
  assert.ok(d(13, 17) >= (P[13].r * e[13] + P[17].r * e[17]) * .9);
  assert.equal(escalas(P, [0, 14])[0], 1);
});
test('nome se lê da esquerda pra direita no mesmo pé, passando pelo furo escolhido', () => {
  for (const [k0, n] of [[13, 5], [2, 2], [11, 5], [5, 3], [14, 4]]) {
    const c = furosDoNome(P, k0, n);
    assert.equal(c.length, n); assert.ok(c.includes(k0)); assert.equal(new Set(c).size, n);
    for (let i = 1; i < n; i++) { assert.ok(P[c[i]].x > P[c[i - 1]].x, `${k0}: ${c}`); assert.equal(P[c[i]].lado, P[k0].lado); }
  }
});
test('nome grande demais pro pé usa os outros furos livres, sem repetir', () => {
  const livres = P.filter(p => ![0, 1, 3].includes(p.i)), c = furosDoNome(livres, 5, 8);
  assert.equal(c.length, 8); assert.equal(new Set(c).size, 8); assert.ok(!c.includes(0)); assert.ok(c.includes(5));
  assert.equal(furosDoNome(livres, 5, 40).length, livres.length);
});
