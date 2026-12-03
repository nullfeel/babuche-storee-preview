import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parDoKit, botonsDoKit } from '../kits.js';
import { completarLoja } from '../loja.js';

const modelos = [{ id: 't', ativo: true, cores: [{ nome: 'Rosa' }, { nome: 'Preto' }], furos: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }];
const pins = { laco: {}, pooh: {} };
const kit = { id: 'k', nome: 'Laços', modelo: 't', cor: 'Preto', botons: { a: 'laco', c: '#M' } };

test('kit vira um par com os botons nos furos certos e sem tamanho', () => {
  assert.deepEqual(parDoKit(kit, modelos, pins), { modelo: 't', cor: 'Preto', tamanho: '', botons: { 0: { kind: 'pin', id: 'laco' }, 2: { kind: 'letter', char: 'M' } } });
});
test('ida e volta mantém os furos mesmo se outro furo for apagado', () => {
  const p = parDoKit(kit, modelos, pins);
  assert.deepEqual(botonsDoKit(p.botons, modelos[0].furos), kit.botons);
  const menos = [{ ...modelos[0], furos: modelos[0].furos.filter(f => f.id !== 'b') }];
  assert.deepEqual(Object.keys(parDoKit(kit, menos, pins).botons), ['0', '1']);
});
test('some o que não existe mais; kit sem modelo ou sem boton não aparece', () => {
  assert.equal(parDoKit({ ...kit, cor: 'Sumiu', botons: { a: 'apagado', b: 'pooh' } }, modelos, pins).cor, 'Rosa');
  assert.deepEqual(parDoKit({ ...kit, botons: { a: 'apagado', b: 'pooh' } }, modelos, pins).botons, { 1: { kind: 'pin', id: 'pooh' } });
  assert.equal(parDoKit({ ...kit, modelo: 'x' }, modelos, pins), null);
  assert.equal(parDoKit({ ...kit, botons: { a: 'apagado' } }, modelos, pins), null);
  assert.equal(parDoKit(kit, [{ ...modelos[0], ativo: false }], pins), null);
});
test('loja antiga ganha kits e avaliações vazios', () => {
  assert.deepEqual([completarLoja({}).kits, completarLoja({}).avaliacoes], [[], []]);
});
