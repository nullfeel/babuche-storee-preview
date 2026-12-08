import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fotoDe, itensCatalogo, marcasDe, maxBotons } from '../catalogo.js';

const m1 = { id: 't', nome: 'Tradicional', marca: 'Costa', preco: 55, precoInfantil: 45, ativo: true, foto: 'img/base.webp', tingir: true, cores: [{ nome: 'Rosa', hex: '#f9c', foto: 'rosa.jpg' }, { nome: 'Preto', hex: '#333' }, { nome: 'Lilás', hex: '#c9f', esgotada: true }] };
const m2 = { id: 'p', nome: 'Plataforma', preco: 70, ativo: true, foto: 'plat.jpg', tingir: false, cores: [{ nome: 'Branco', hex: '#fff' }] };

test('a cor com foto própria usa a foto dela, sem pintar', () => {
  assert.deepEqual(fotoDe(m1, m1.cores[0]), { src: 'rosa.jpg', tingir: false, real: true });
});
test('cor sem foto: pinta a foto recortada do modelo, ou mostra a foto do modelo como está', () => {
  assert.deepEqual(fotoDe(m1, m1.cores[1]), { src: 'img/base.webp', tingir: true, real: false });
  assert.deepEqual(fotoDe(m2, m2.cores[0]), { src: 'plat.jpg', tingir: false, real: false });
  assert.deepEqual(fotoDe({ cores: [] }, { nome: 'X', foto: 'x.jpg' }), { src: 'x.jpg', tingir: false, real: true });
});
test('catálogo: um item por cor que tem, com marca e o menor preço', () => {
  const l = itensCatalogo([m1, m2, { ...m2, id: 'off', ativo: false }]);
  assert.deepEqual(l.map(i => `${i.modelo}/${i.cor}`), ['t/Rosa', 't/Preto', 'p/Branco']);
  assert.equal(l[0].marca, 'Costa'); assert.equal(l[2].marca, '');
  assert.equal(l[0].preco, 45); assert.equal(l[2].preco, 70);
  assert.equal(l[0].real, true); assert.equal(l[1].real, false);
});
test('marcas aparecem uma vez cada, na ordem dos modelos', () => {
  assert.deepEqual(marcasDe([m1, m2, { ...m1, id: 'x', marca: ' costa ' }, { ...m1, id: 'y', marca: 'Kenner' }]), ['Costa', 'Kenner']);
});
test('quantos botons cabem: o número do painel, senão os furos marcados, senão 12', () => {
  assert.equal(maxBotons({ maxBotons: 8, furos: [1, 2] }), 8);
  assert.equal(maxBotons({ furos: [1, 2, 3] }), 3);
  assert.equal(maxBotons({}), 12);
  assert.equal(maxBotons({ maxBotons: 0 }), 12);
});
