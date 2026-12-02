import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularPedido, precoBabuche } from '../preco.js';

const ctx = (combos = []) => ({
  modelos: { tradicional: { id: 'tradicional', preco: 55, precoInfantil: 45 }, plataforma: { id: 'plataforma', preco: 70 } },
  pins: { a: { nome: 'A', tipo: 'emb', price: 5 }, b: { nome: 'B', tipo: '3d', price: 20 } },
  precoLetra: 5,
  combos,
});
const par = (modelo, tamanho, ...bs) => ({ modelo, cor: 'Rosa', tamanho, botons: Object.fromEntries(bs.map((b, i) => [i, b.startsWith('#') ? { kind: 'letter', char: b.slice(1) } : { kind: 'pin', id: b }])) });

test('sem combos soma babuche + botons + letras', () => {
  const r = calcularPedido([par('tradicional', '39/40', 'a', 'b', '#M')], ctx());
  assert.equal(r.total, 85);
  assert.equal(r.economia, 0);
});

test('preco infantil', () => {
  assert.equal(calcularPedido([par('tradicional', '25/26')], ctx()).linhas[0].babuche, 45);
  assert.equal(calcularPedido([par('tradicional', '')], ctx()).linhas[0].babuche, 55);
  assert.equal(calcularPedido([par('tradicional', '?')], ctx()).linhas[0].babuche, 55);
  assert.equal(precoBabuche({ preco: 70 }, '25/26'), 70);
});

test('combo de pares cobre só a babuche', () => {
  const ps = [1, 2, 3].map(() => par('tradicional', '39/40', 'b'));
  const r = calcularPedido(ps, ctx([{ id: 'c', nome: '3 por 100', tipo: 'pares', alvo: 'tradicional', qtd: 3, preco: 100, ativo: true }]));
  assert.equal(r.total, 160);
  assert.equal(r.economia, 65);
});

test('combo usa os pares mais caros primeiro e cada par uma vez', () => {
  const ps = [par('tradicional', '39/40'), par('tradicional', '39/40'), par('plataforma', '39/40'), par('plataforma', '39/40')];
  const r = calcularPedido(ps, ctx([{ id: 'c', nome: '2 por 100', tipo: 'pares', alvo: 'todos', qtd: 2, preco: 100, ativo: true }]));
  assert.equal(r.combos[0].vezes, 2);
  assert.equal(r.total, 200);
});

test('combos disputando itens escolhem o menor total', () => {
  const ps = [1, 2, 3].map(() => par('tradicional', '39/40'));
  const r = calcularPedido(ps, ctx([
    { id: 'A', nome: 'A', tipo: 'pares', alvo: 'todos', qtd: 2, preco: 90, ativo: true },
    { id: 'B', nome: 'B', tipo: 'pares', alvo: 'tradicional', qtd: 3, preco: 100, ativo: true },
  ]));
  assert.equal(r.total, 100);
});

test('combo inativo ou que encarece é ignorado', () => {
  const ps = [par('tradicional', '39/40'), par('tradicional', '39/40')];
  assert.equal(calcularPedido(ps, ctx([{ id: 'c', nome: 'x', tipo: 'pares', alvo: 'todos', qtd: 2, preco: 200, ativo: true }])).combos.length, 0);
  assert.equal(calcularPedido(ps, ctx([{ id: 'c', nome: 'x', tipo: 'pares', alvo: 'todos', qtd: 2, preco: 10, ativo: false }])).combos.length, 0);
});

test('combo de botons por tipo, letras como tipo letra', () => {
  const r = calcularPedido([par('tradicional', '39/40', 'a', 'a', 'a', 'a', 'b')], ctx([{ id: 'c', nome: 'emb', tipo: 'botons', alvo: 'emb', qtd: 3, preco: 10, ativo: true }]));
  assert.equal(r.economia, 5);
  const l = calcularPedido([par('tradicional', '39/40', '#A', '#B', '#C')], ctx([{ id: 'c', nome: 'letras', tipo: 'botons', alvo: 'letra', qtd: 3, preco: 10, ativo: true }]));
  assert.equal(l.economia, 5);
});

test('nunca maior que sem combos', () => {
  const ps = [par('tradicional', '39/40', 'b', 'a'), par('plataforma', '25/26', '#Z')];
  const combos = [
    { id: '1', nome: '1', tipo: 'pares', alvo: 'todos', qtd: 2, preco: 150, ativo: true },
    { id: '2', nome: '2', tipo: 'botons', alvo: 'todos', qtd: 3, preco: 40, ativo: true },
  ];
  const r = calcularPedido(ps, ctx(combos));
  assert.ok(r.total <= r.subtotal);
  assert.equal(r.subtotal, calcularPedido(ps, ctx()).total);
});
