import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizar } from '../store.js';

const semente = { precos: { babuche: 55 }, loja: {}, pins: [], posts: [], modelos: [{ id: 'b', ordem: 1 }, { id: 'a', ordem: 0 }], combos: [{ id: 'c' }] };

test('dados demo antigos recebem modelos e combos da semente', () => {
  const r = normalizar({ precos: { babuche: 60 }, loja: {}, pins: [], posts: [] }, semente);
  assert.deepEqual(r.modelos.map(m => m.id), ['a', 'b']);
  assert.deepEqual(r.combos.map(c => c.id), ['c']);
  assert.equal(r.precos.babuche, 60);
});

test('lista vazia explícita é mantida', () => {
  const r = normalizar({ precos: {}, loja: {}, pins: [], posts: [], modelos: [], combos: [] }, semente);
  assert.deepEqual(r.modelos, []);
  assert.deepEqual(r.combos, []);
});

test('ordena modelos por ordem', () => {
  const r = normalizar({ modelos: [{ id: 'z', ordem: 5 }, { id: 'y', ordem: 2 }] }, semente);
  assert.deepEqual(r.modelos.map(m => m.id), ['y', 'z']);
});
