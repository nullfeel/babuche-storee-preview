import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kitsDoSite, filtrarBotons, paresDeVerdade, novosExtras, contarExtras } from '../avulsos.js';

test('kitsDoSite: só ativos e válidos, por ordem', () => {
  const loja = { kitsBotons: [
    { id: 'b', nome: 'Natal', foto: 'x.webp', qtd: 6, preco: 25, ativo: true, ordem: 2 },
    { id: 'a', nome: 'Laços', foto: 'y.webp', qtd: 4, preco: 18, ativo: true, ordem: 1 },
    { id: 'c', nome: 'Off', foto: 'z.webp', qtd: 3, preco: 10, ativo: false, ordem: 0 },
    { id: 'd', nome: 'Sem foto', foto: '', qtd: 3, preco: 10, ativo: true, ordem: 0 },
  ] };
  assert.deepEqual(kitsDoSite(loja).map(k => k.id), ['a', 'b']);
  assert.deepEqual(kitsDoSite({}), []);
});
test('kitsDoSite descarta kit sem nome, qtd ou preço válidos', () => {
  const base = { foto: 'x.webp', ativo: true, ordem: 0 };
  const loja = { kitsBotons: [
    { ...base, id: 'a', nome: '', qtd: 2, preco: 5 },
    { ...base, id: 'b', nome: 'B', qtd: 0, preco: 5 },
    { ...base, id: 'c', nome: 'C', qtd: 2, preco: 0 },
    { ...base, id: 'd', nome: 'D', qtd: 2, preco: 5 },
  ] };
  assert.deepEqual(kitsDoSite(loja).map(k => k.id), ['d']);
});
test('filtrarBotons: busca sem acento e filtro por tipo', () => {
  const pins = [{ nome: 'Unicórnio 1', tipo: 'emb' }, { nome: 'Stitch', tipo: '3d' }, { nome: 'Unicórnio 2', tipo: '3d' }];
  assert.equal(filtrarBotons(pins, { busca: 'UNICORNIO' }).length, 2);
  assert.deepEqual(filtrarBotons(pins, { busca: 'unic', tipo: '3d' }).map(p => p.nome), ['Unicórnio 2']);
  assert.equal(filtrarBotons(pins, {}).length, 3);
});
test('paresDeVerdade ignora par sem número e sem botons', () => {
  const pares = [{ tamanho: '', botons: {} }, { tamanho: '35/36', botons: {} }, { tamanho: '', botons: { 0: { kind: 'pin', id: 'x' } } }];
  assert.equal(paresDeVerdade(pares).length, 2);
});
test('novosExtras é vazio e novo a cada chamada', () => {
  assert.deepEqual(novosExtras(), { botons: {}, kits: {} });
  assert.notEqual(novosExtras(), novosExtras());
});
test('contarExtras soma quantidades', () => {
  assert.equal(contarExtras({ botons: { a: 2, b: 1 }, kits: { k: 3 } }), 6);
  assert.equal(contarExtras(undefined), 0);
});
