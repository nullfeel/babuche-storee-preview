import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarSenha, erroSenha } from '../store.js';

test('senha curta é recusada', () => assert.match(validarSenha('abc12', 'abc12'), /6/));
test('as duas precisam ser iguais', () => assert.match(validarSenha('babuche1', 'babuche2'), /iguais/));
test('senha vazia é recusada', () => assert.notEqual(validarSenha('', ''), ''));
test('senha boa passa', () => assert.equal(validarSenha('babuche2026', 'babuche2026'), ''));
test('espaços nas pontas contam como erro de digitação', () => assert.match(validarSenha(' babuche1', ' babuche1'), /espaço/));

test('senha igual à antiga vira aviso em português', () =>
  assert.match(erroSenha({ message: 'New password should be different from the old password.' }), /diferente/));
test('sessão vencida pede pra entrar de novo', () =>
  assert.match(erroSenha({ message: 'Auth session missing!' }), /entre de novo/i));
test('falha de rede vira aviso de conexão', () =>
  assert.match(erroSenha({ message: 'Failed to fetch', status: 0 }), /conex/i));
