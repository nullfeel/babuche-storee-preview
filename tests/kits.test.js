import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parDoKit, botonsDoKit } from '../kits.js';
import { completarLoja } from '../loja.js';

const modelos = [{ id: 't', ativo: true, cores: [{ nome: 'Rosa' }, { nome: 'Preto' }], furos: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }];
const pins = { laco: {}, pooh: {} };
const kit = { id: 'k', nome: 'Laços', modelo: 't', cor: 'Preto', botons: { a: 'laco', c: '#M' } };

test('kit vira um par com a lista de botons e sem tamanho', () => {
  assert.deepEqual(parDoKit({ ...kit, botons: ['laco', '#M'] }, modelos, pins), { modelo: 't', cor: 'Preto', tamanho: '', botons: { 0: { kind: 'pin', id: 'laco' }, 1: { kind: 'letter', char: 'M' } } });
});
test('kit antigo (por furo) vira lista na ordem dos furos; a volta é uma lista', () => {
  const p = parDoKit({ ...kit, botons: { c: '#M', a: 'laco' } }, modelos, pins);
  assert.deepEqual(p.botons, { 0: { kind: 'pin', id: 'laco' }, 1: { kind: 'letter', char: 'M' } });
  assert.deepEqual(botonsDoKit(p.botons), ['laco', '#M']);
});
test('some o que não existe mais; kit sem modelo ou sem boton não aparece', () => {
  assert.equal(parDoKit({ ...kit, cor: 'Sumiu', botons: { a: 'apagado', b: 'pooh' } }, modelos, pins).cor, 'Rosa');
  assert.deepEqual(parDoKit({ ...kit, botons: ['apagado', 'pooh'] }, modelos, pins).botons, { 0: { kind: 'pin', id: 'pooh' } });
  assert.equal(parDoKit({ ...kit, modelo: 'x' }, modelos, pins), null);
  assert.equal(parDoKit({ ...kit, botons: ['apagado'] }, modelos, pins), null);
  assert.equal(parDoKit(kit, [{ ...modelos[0], ativo: false }], pins), null);
});
test('loja antiga ganha kits e avaliações vazios', () => {
  assert.deepEqual([completarLoja({}).kits, completarLoja({}).avaliacoes], [[], []]);
});
