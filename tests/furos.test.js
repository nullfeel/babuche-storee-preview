import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ajustarTodos } from '../painel/furos.js';

const m = () => ({ divisa: .5, furos: [{ id: 'a', x: .2, y: .4, s: 1 }, { id: 'b', x: .6, y: .6, s: 1 }] });

test('mover todos leva os furos e a divisa juntos', () => {
  const r = ajustarTodos(m(), { dx: .1, dy: -.1 });
  assert.deepEqual(r.furos.map(f => [f.id, f.x, f.y]), [['a', .3, .3], ['b', .7, .5]]);
  assert.equal(r.divisa, .6);
});
test('abrir e fechar mantém o centro e os ids', () => {
  const r = ajustarTodos(m(), { k: 1.5 });
  assert.deepEqual(r.furos.map(f => [f.id, f.x, f.y]), [['a', .1, .35], ['b', .7, .65]]);
});
test('não deixa nenhum furo sair da foto nem altera o original', () => {
  const o = m(); assert.equal(ajustarTodos(o, { dx: .5 }), null); assert.deepEqual(o, m());
  assert.equal(ajustarTodos({ divisa: .5, furos: [] }, { dx: .1 }), null);
});
