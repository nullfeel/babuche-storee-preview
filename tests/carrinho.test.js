import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ordemFuros, ladoDe, novoPar, codificar, decodificar, limpar } from '../carrinho.js';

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
  const p1 = { ...novoPar('tradicional', 'Rosa'), tamanho: '37/38', botons: { 1: { kind: 'pin', id: 'pooh' }, 5: { kind: 'letter', char: 'M' } } };
  const p2 = { ...novoPar('tradicional', 'Branco'), tamanho: '25/26' };
  const ped = { pares: [p1, p2], atual: 1 };
  assert.deepEqual(decodificar(codificar(ped), cat()), ped);
});

test('link v1 vira N pares Tradicional', () => {
  const t = b64({ c: 1, p: [['0-3', 'hello-kitty'], ['1-6', '#M']], q: 2, s: ['35/36', ''] });
  const ped = decodificar(t, cat());
  assert.equal(ped.pares.length, 2);
  const o = ordemFuros(FUROS, .5);
  for (const p of ped.pares) {
    assert.equal(p.modelo, 'tradicional');
    assert.equal(p.cor, 'Rosa bebê');
    assert.deepEqual(p.botons, { [o[0]]: { kind: 'pin', id: 'hello-kitty' }, [o[1]]: { kind: 'letter', char: 'M' } });
  }
  assert.deepEqual(ped.pares.map(p => p.tamanho), ['35/36', '']);
});

test('limpar descarta só o que sumiu', () => {
  const ped = { pares: [{ modelo: 'tradicional', cor: 'Dourada', tamanho: '', botons: { 1: { kind: 'pin', id: 'sumiu' }, 2: { kind: 'pin', id: 'pooh' }, 99: { kind: 'pin', id: 'pooh' } } }], atual: 0 };
  const r = limpar(ped, cat());
  assert.equal(r.pares.length, 1);
  assert.equal(r.pares[0].cor, 'Rosa');
  assert.deepEqual(r.pares[0].botons, { 2: { kind: 'pin', id: 'pooh' } });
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

test('furo apagado no painel não muda os outros botons de lugar', () => {
  const furos = FUROS.map((f, i) => ({ ...f, id: 'f' + i }));
  const c1 = { ...cat(), modelos: [{ id: 'tradicional', ativo: true, divisa: .5, furos, cores: CORES }] };
  const ped = { pares: [{ ...novoPar('tradicional', 'Rosa'), botons: { 3: { kind: 'pin', id: 'pooh' }, 5: { kind: 'pin', id: 'hello-kitty' } } }], atual: 0 };
  const t = codificar(ped, c1);
  const c2 = { ...c1, modelos: [{ ...c1.modelos[0], furos: furos.filter(f => f.id !== 'f3') }] };
  const r = limpar(decodificar(t, c2), c2);
  assert.deepEqual(r.pares[0].botons, { 4: { kind: 'pin', id: 'hello-kitty' } });
});

test('limpar tira o número que o modelo não tem mais', () => {
  const c = cat(); c.modelos[0].grades = ['Adulto'];
  const ped = { pares: ['25/26', '39/40', '?', ''].map(tamanho => ({ ...novoPar('tradicional', 'Rosa'), tamanho })), atual: 0 };
  assert.deepEqual(limpar(ped, c).pares.map(p => p.tamanho), ['', '39/40', '?', '']);
  assert.equal(limpar(ped, cat()).pares[0].tamanho, '25/26'); // modelo sem grades: não mexe
});
