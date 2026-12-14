import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ordemFuros, ladoDe, novoPar, codificar, decodificar, limpar, listaDe, comLista } from '../carrinho.js';

const CORES = ['Rosa', 'Rosa bebê', 'Branco'].map(nome => ({ nome, hex: '#fff' }));
// 4 furos de cada lado; o do meio de cada lado é o 1 (esq) e o 5 (dir)
const FUROS = [
  { x: .1, y: .2, s: 1 }, { x: .25, y: .5, s: 1 }, { x: .4, y: .8, s: 1 }, { x: .2, y: .9, s: 1 },
  { x: .6, y: .2, s: 1 }, { x: .75, y: .5, s: 1 }, { x: .9, y: .8, s: 1 }, { x: .8, y: .95, s: 1 },
];
const cat = () => ({
  modelos: [
    { id: 'tradicional', ativo: true, divisa: .5, furos: FUROS, cores: CORES },
    { id: 'costa', ativo: false, divisa: .5, furos: FUROS, cores: CORES },
  ],
  pins: { 'hello-kitty': {}, pooh: {} },
});
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

test('ladoDe usa a divisa', () => {
  assert.equal(ladoDe({ x: .3 }, .5), 0);
  assert.equal(ladoDe({ x: .7 }, .5), 1);
});

test('ordemFuros alterna os lados e começa pelo centro', () => {
  const o = ordemFuros(FUROS, .5);
  assert.equal(o.length, 8);
  assert.equal(o[0], 1);
  assert.equal(o[1], 5);
  assert.equal(ladoDe(FUROS[o[2]], .5), 0);
  assert.equal(ladoDe(FUROS[o[3]], .5), 1);
});

test('codificar/decodificar ida e volta', () => {
  const p1 = { ...novoPar('tradicional', 'Rosa'), tamanho: '37/38', botons: { 0: { kind: 'pin', id: 'pooh' }, 1: { kind: 'letter', char: 'M' }, 2: { kind: 'pin', id: 'pooh' } } };
  const p2 = { ...novoPar('tradicional', 'Branco'), tamanho: '25/26' };
  const ped = { pares: [p1, p2], atual: 1, extras: { botons: {}, kits: {} } };
  assert.deepEqual(decodificar(codificar(ped), cat()), ped);
});

test('link v1 vira N pares Tradicional', () => {
  const t = b64({ c: 1, p: [['0-3', 'hello-kitty'], ['1-6', '#M']], q: 2, s: ['35/36', ''] });
  const ped = decodificar(t, cat());
  assert.equal(ped.pares.length, 2);
  for (const p of ped.pares) {
    assert.equal(p.modelo, 'tradicional');
    assert.equal(p.cor, 'Rosa bebê');
    assert.deepEqual(p.botons, { 0: { kind: 'pin', id: 'hello-kitty' }, 1: { kind: 'letter', char: 'M' } });
  }
  assert.deepEqual(ped.pares.map(p => p.tamanho), ['35/36', '']);
});

test('limpar descarta só o que sumiu', () => {
  const ped = { pares: [{ modelo: 'tradicional', cor: 'Dourada', tamanho: '', botons: { 1: { kind: 'pin', id: 'sumiu' }, 2: { kind: 'pin', id: 'pooh' }, 99: { kind: 'pin', id: 'pooh' } } }], atual: 0 };
  const r = limpar(ped, cat());
  assert.equal(r.pares.length, 1);
  assert.equal(r.pares[0].cor, 'Rosa');
  assert.deepEqual(r.pares[0].botons, { 0: { kind: 'pin', id: 'pooh' }, 1: { kind: 'pin', id: 'pooh' } });
});

test('limpar com modelo desativado', () => {
  const r = limpar({ pares: [novoPar('costa', 'Rosa')], atual: 3 }, cat());
  assert.equal(r.pares.length, 1);
  assert.equal(r.pares[0].modelo, 'tradicional');
  assert.equal(r.atual, 0);
});

test('decodificar lixo devolve null', () => {
  assert.equal(decodificar('%%%lixo', cat()), null);
  assert.equal(decodificar(b64({ v: 9 }), cat()), null);
});

test('link v2 (com furos) vira a lista na ordem dos furos', () => {
  const t = b64({ v: 2, a: 0, i: [['tradicional', 'Rosa', '37/38', [[5, 'pooh'], ['f1', '#A'], [2, 'hello-kitty']]]] });
  const c = cat(); c.modelos[0].furos = FUROS.map((f, i) => ({ ...f, id: 'f' + i }));
  assert.deepEqual(decodificar(t, c).pares[0].botons, { 0: { kind: 'letter', char: 'A' }, 1: { kind: 'pin', id: 'hello-kitty' }, 2: { kind: 'pin', id: 'pooh' } });
});

test('limpar corta o que passa do limite do modelo', () => {
  const c = cat(); c.modelos[0].maxBotons = 2;
  const ped = { pares: [{ ...novoPar('tradicional', 'Rosa'), botons: comLista(['pooh', 'pooh', 'hello-kitty'].map(id => ({ kind: 'pin', id }))) }], atual: 0 };
  assert.deepEqual(listaDe(limpar(ped, c).pares[0].botons).map(b => b.id), ['pooh', 'pooh']);
});

test('listaDe segue a ordem numérica e comLista numera de novo', () => {
  const l = listaDe({ 10: 'c', 2: 'a', 3: 'b' });
  assert.deepEqual(l, ['a', 'b', 'c']);
  assert.deepEqual(comLista(l), { 0: 'a', 1: 'b', 2: 'c' });
});

test('limpar tira o número que o modelo não tem mais', () => {
  const c = cat(); c.modelos[0].grades = ['Adulto'];
  const ped = { pares: ['25/26', '39/40', '?', ''].map(tamanho => ({ ...novoPar('tradicional', 'Rosa'), tamanho })), atual: 0 };
  assert.deepEqual(limpar(ped, c).pares.map(p => p.tamanho), ['', '39/40', '?', '']);
  assert.equal(limpar(ped, cat()).pares[0].tamanho, '25/26'); // modelo sem grades: não mexe
});

test('v4 guarda e devolve avulsos e kits', () => {
  const ped = { pares: [], atual: 0, extras: { botons: { 'hello-kitty': 3 }, kits: { k1: 1 } } };
  assert.deepEqual(decodificar(codificar(ped), cat()).extras, ped.extras);
});
test('pedido sem extras vira link v4 com extras vazios', () => {
  const d = decodificar(codificar({ pares: [novoPar('tradicional', 'Rosa')], atual: 0 }), cat());
  assert.deepEqual(d.extras, { botons: {}, kits: {} });
  assert.equal(d.pares.length, 1);
});
test('link v3 antigo abre com extras vazios', () => {
  const d = decodificar(b64({ v: 3, a: 0, i: [['tradicional', 'Rosa', '35/36', ['hello-kitty']]] }), cat());
  assert.deepEqual(d.extras, { botons: {}, kits: {} });
  assert.equal(d.pares.length, 1);
});
test('limpar tira boton escondido e kit que saiu', () => {
  const r = limpar({ pares: [], extras: { botons: { 'hello-kitty': 2, sumiu: 1 }, kits: { k1: 1, velho: 2 } } }, { ...cat(), kits: { k1: {} } });
  assert.deepEqual(r.extras, { botons: { 'hello-kitty': 2 }, kits: { k1: 1 } });
});
test('limpar corta quantidade estranha', () => {
  const r = limpar({ pares: [], extras: { botons: { 'hello-kitty': 500 }, kits: { k1: 0 } } }, { ...cat(), kits: { k1: {} } });
  assert.deepEqual(r.extras, { botons: { 'hello-kitty': 99 }, kits: {} });
});
test('limpar sem extras devolve extras vazios', () => {
  assert.deepEqual(limpar({ pares: [] }, cat()).extras, { botons: {}, kits: {} });
});
test('link com id de protótipo ("constructor") cai fora', () => {
  const ped = { pares: [{ modelo: 'tradicional', cor: 'Rosa', tamanho: '', botons: { 0: { kind: 'pin', id: 'toString' } } }], extras: { botons: { constructor: 3, __proto__x: 1, 'hello-kitty': 1 }, kits: { constructor: 2, hasOwnProperty: 1 } } };
  const r = limpar(ped, { ...cat(), kits: {} });
  assert.deepEqual(r.extras, { botons: { 'hello-kitty': 1 }, kits: {} });
  assert.deepEqual(listaDe(r.pares[0].botons), []);
  const link = Buffer.from(JSON.stringify({ v: 4, a: 0, i: [], b: [['constructor', 3]], k: [['toString', 1]] })).toString('base64url');
  const c = { ...cat(), kits: {} };
  assert.deepEqual(limpar(decodificar(link, c), c).extras, { botons: {}, kits: {} }); // o site abre o link assim
});
