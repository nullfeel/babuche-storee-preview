import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entrarComTentativas } from '../store.js';

const rede = { name: 'AuthRetryableFetchError', message: 'Failed to fetch', status: 0 };
const ok = { error: null };
const seq = respostas => { let i = 0; const f = async () => { f.n = ++i; const r = respostas[Math.min(i, respostas.length) - 1]; if (r instanceof Error) throw r; return r; }; f.n = 0; return f; };

test('falha de rede tenta de novo e entra', async () => {
  const f = seq([{ error: rede }, ok]);
  await entrarComTentativas(f, { espera: 0 });
  assert.equal(f.n, 2);
});

test('erro 5xx do servidor também tenta de novo', async () => {
  const f = seq([{ error: { message: 'x', status: 526 } }, { error: { message: 'x', status: 502 } }, ok]);
  await entrarComTentativas(f, { espera: 0 });
  assert.equal(f.n, 3);
});

test('exceção de rede (fetch rejeitado) tenta de novo', async () => {
  const f = seq([new TypeError('Failed to fetch'), ok]);
  await entrarComTentativas(f, { espera: 0 });
  assert.equal(f.n, 2);
});

test('rede sempre fora: mensagem em português, sem "Failed to fetch"', async () => {
  const f = seq([{ error: rede }]);
  await assert.rejects(entrarComTentativas(f, { espera: 0 }), e => {
    assert.match(e.message, /conex/i);
    assert.doesNotMatch(e.message, /fetch/i);
    return true;
  });
  assert.equal(f.n, 3);
});

test('senha errada não tenta de novo e avisa em português', async () => {
  const f = seq([{ error: { message: 'Invalid login credentials', status: 400 } }]);
  await assert.rejects(entrarComTentativas(f, { espera: 0 }), /E-mail ou senha incorretos/);
  assert.equal(f.n, 1);
});

test('outro erro desconhecido vira mensagem amigável', async () => {
  const f = seq([{ error: { message: 'Email not confirmed', status: 400 } }]);
  await assert.rejects(entrarComTentativas(f, { espera: 0 }), e => { assert.doesNotMatch(e.message, /^Email not/); return true; });
  assert.equal(f.n, 1);
});
