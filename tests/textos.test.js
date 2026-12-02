import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const ler = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
// "pin" como palavra de texto; nomes de arquivo, ids e chaves de dados ficam de fora
const PALAVRA = /(?<![\w/\-"'#.$`[{])pins?(?![\w/\-"'`.(:=\]}])/gi;

test('textos que a cliente lê falam boton, nunca pin', () => {
  for (const f of ['index.html', 'loja.js', 'data/catalogo.json']) assert.deepEqual(ler(f).match(PALAVRA) || [], [], f);
});

test('prévia do link: imagem com endereço completo, 1200x630 e leve', () => {
  const h = ler('index.html');
  const url = h.match(/property="og:image" content="([^"]+)"/)[1];
  assert.match(url, /^https:\/\//);
  const arq = new URL('../img/' + url.split('/img/')[1], import.meta.url);
  assert.ok(statSync(arq).size < 300 * 1024);
  assert.match(h, /og:image:width" content="1200"/);
  assert.match(h, /og:image:height" content="630"/);
});
