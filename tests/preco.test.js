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

// referência exata (força bruta sobre os itens) para conferir o cálculo em pedidos pequenos
function melhorDescontoExato(pares, c) {
  const itens = [];
  for (const p of pares) {
    itens.push({ tipo: 'pares', alvo: p.modelo, valor: precoBabuche(c.modelos[p.modelo], p.tamanho) });
    for (const b of Object.values(p.botons)) itens.push(b.kind === 'letter' ? { tipo: 'botons', alvo: 'letra', valor: c.precoLetra } : { tipo: 'botons', alvo: c.pins[b.id].tipo, valor: c.pins[b.id].price });
  }
  const combos = c.combos.filter(x => x.ativo);
  const memo = new Map();
  const best = mask => {
    if (!mask) return 0;
    if (memo.has(mask)) return memo.get(mask);
    const i = 31 - Math.clz32(mask & -mask), resto = mask & ~(1 << i);
    let r = best(resto);
    for (const k of combos) {
      const ok = j => itens[j].tipo === k.tipo && (k.alvo === 'todos' || itens[j].alvo === k.alvo);
      if (!ok(i)) continue;
      const cand = []; for (let j = 0; j < itens.length; j++) if ((resto >> j) & 1 && ok(j)) cand.push(j);
      const escolhe = (from, falta, m, soma) => {
        if (!falta) { if (soma > k.preco) r = Math.max(r, soma - k.preco + best(m)); return; }
        for (let t = from; t < cand.length; t++) escolhe(t + 1, falta - 1, m & ~(1 << cand[t]), soma + itens[cand[t]].valor);
      };
      escolhe(0, k.qtd - 1, resto, itens[i].valor);
    }
    memo.set(mask, r);
    return r;
  };
  return best((1 << itens.length) - 1);
}

test('acha a combinação de combos mais barata (conferido contra força bruta)', () => {
  let s = 11; const rnd = n => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) % n; };
  const ids = ['a', 'b', 'c', 'd', '#A'], mods = ['tradicional', 'plataforma'], tams = ['39/40', '25/26'];
  const alvos = { pares: ['todos', 'tradicional', 'plataforma'], botons: ['todos', 'emb', '3d', 'letra'] };
  for (let caso = 0; caso < 3000; caso++) {
    const pares = Array.from({ length: 1 + rnd(4) }, () => par(mods[rnd(2)], tams[rnd(2)], ...Array.from({ length: rnd(5) }, () => ids[rnd(5)])));
    const combos = Array.from({ length: 1 + rnd(4) }, (_, k) => {
      const tipo = rnd(2) ? 'pares' : 'botons';
      return { id: 'k' + k, nome: 'k' + k, tipo, alvo: alvos[tipo][rnd(alvos[tipo].length)], qtd: 1 + rnd(4), preco: tipo === 'pares' ? 30 + rnd(200) : 3 + rnd(50), ativo: true };
    });
    const c = ctx(combos);
    Object.assign(c.pins, { c: { nome: 'C', tipo: 'emb', price: 8 }, d: { nome: 'D', tipo: '3d', price: 15 } });
    if (pares.reduce((n, p) => n + 1 + Object.keys(p.botons).length, 0) > 16) continue;
    assert.equal(calcularPedido(pares, c).economia, melhorDescontoExato(pares, c), `caso ${caso}: ${JSON.stringify({ pares, combos })}`);
  }
});

test('descreve o combo em uma frase', async () => {
  const { descreverCombo } = await import('../preco.js');
  const mods = [{ id: 'tradicional', nome: 'Tradicional' }];
  assert.equal(descreverCombo({ tipo: 'pares', alvo: 'tradicional', qtd: 3, preco: 100 }, mods), '3 pares de Tradicional por R$ 100');
  assert.equal(descreverCombo({ tipo: 'pares', alvo: 'todos', qtd: 2, preco: 99.9 }, mods), '2 pares de qualquer modelo por R$ 99,90');
  assert.equal(descreverCombo({ tipo: 'botons', alvo: 'emb', qtd: 3, preco: 10 }, mods), '3 emborrachados por R$ 10');
  assert.equal(descreverCombo({ tipo: 'botons', alvo: 'letra', qtd: 4, preco: 15 }, mods), '4 letras por R$ 15');
});
