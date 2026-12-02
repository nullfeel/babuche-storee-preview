import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { completarLoja, frete, TEXTOS, linkMapa, usuarioInsta, lerNumeros } from '../loja.js';
import { normalizar, publico } from '../store.js';
import { faltaPraCombo } from '../preco.js';
import { limpar } from '../carrinho.js';

test('loja antiga recebe os padrões sem perder o que a dona salvou', () => {
  const l = completarLoja({ whatsapp: '5519', entrega: { retirar: false }, secoes: { festas: false } });
  assert.equal(l.whatsapp, '5519');
  assert.equal(l.entrega.retirar, false);
  assert.equal(l.entrega.entregar, true);
  assert.deepEqual(l.entrega.bairros, []);
  assert.equal(l.secoes.festas, false);
  assert.equal(l.secoes.presente, true);
  assert.deepEqual(completarLoja({ pagamentos: [], temas: [] }).temas, []);
  assert.notEqual(completarLoja().entrega, completarLoja().entrega, 'não divide o mesmo objeto');
});

test('frete: retirar, bairro com taxa, bairro de fora e grátis acima de', () => {
  const l = completarLoja({ entrega: { bairros: [{ nome: 'Centro', taxa: 8 }, { nome: 'Amanda', taxa: 0 }], gratisAcima: 150 } });
  assert.equal(frete(l, 'retirar', 'Centro', 50), 0);
  assert.equal(frete(l, 'entrega', 'Centro', 50), 8);
  assert.equal(frete(l, 'entrega', 'Amanda', 50), 0);
  assert.equal(frete(l, 'entrega', '', 50), null);
  assert.equal(frete(l, 'entrega', 'Centro', 150), 0);
  assert.equal(frete(l, 'entrega', '', 200), null, 'fora da lista continua a combinar');
});

test('todo texto editável existe na página com o mesmo padrão', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const t of TEXTOS) {
    const m = html.match(new RegExp(`data-t="${t.k}"[^>]*>([\\s\\S]*?)</(?:p|span|h2|h1|a)>`));
    assert.ok(m, 'falta data-t ' + t.k);
    const limpo = m[1].replace(/<b data-preco="babuche">.*?<\/b>/, '{preco}').replace(/&nbsp;/g, ' ').trim();
    assert.equal(limpo, t.padrao, t.k);
  }
});

test('instagram e mapa', () => {
  for (const v of ['@babuche_storee', 'https://www.instagram.com/babuche_storee/?hl=pt', 'babuche_storee']) assert.equal(usuarioInsta(v), 'babuche_storee');
  assert.match(linkMapa({ endereco: 'Rua A, 1', bairro: 'B' }), /query=Rua%20A%2C%201%2C%20B$/);
});

test('numerações digitadas', () => {
  assert.deepEqual(lerNumeros('21/22, 23/24 ;25/26, 21/22,'), ['21/22', '23/24', '25/26']);
});

test('cor esgotada não vai pro site', () => {
  const d = publico(normalizar({ modelos: [{ id: 'a', ativo: true, cores: [{ nome: 'R' }, { nome: 'V', esgotada: true }] }] }, {}));
  assert.deepEqual(d.modelos[0].cores.map(c => c.nome), ['R']);
});

test('número esgotado sai do pedido guardado', () => {
  const cat = { pins: {}, modelos: [{ id: 'a', ativo: true, grades: ['Adulto'], esgotados: ['37/38'], cores: [{ nome: 'R' }], furos: [] }] };
  const p = t => limpar({ pares: [{ modelo: 'a', cor: 'R', tamanho: t, botons: {} }], atual: 0 }, cat).pares[0].tamanho;
  assert.equal(p('37/38'), '');
  assert.equal(p('39/40'), '39/40');
});

test('avisa quando falta um item pro combo valer', () => {
  const modelos = { a: { id: 'a', nome: 'Trad', preco: 55 } };
  const combos = [{ id: '1', nome: 'x', tipo: 'pares', alvo: 'a', qtd: 3, preco: 100, ativo: true }];
  const ctx = { modelos, pins: {}, precoLetra: 5, combos };
  const par = { modelo: 'a', cor: '', tamanho: '', botons: {} };
  assert.deepEqual(faltaPraCombo([par], ctx), []);
  assert.equal(faltaPraCombo([par, par], ctx)[0].combo.id, '1');
  assert.deepEqual(faltaPraCombo([par, par, par], ctx), []);
  assert.deepEqual(faltaPraCombo([par, par], { ...ctx, combos: [{ ...combos[0], preco: 900 }] }), []);
});
