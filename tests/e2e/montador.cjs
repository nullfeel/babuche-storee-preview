// e2e do montador com modelos, carrinho e combos: node tests/e2e/montador.cjs  (servidor em :8765)
const { chromium } = require(process.env.HOME + '/SuaVez/automacao/node_modules/playwright-core');
const assert = require('assert/strict');
const URL0 = 'http://localhost:8765/';
const SHOTS = process.env.SHOTS || '/tmp';

async function prepara(p, ativos) {
  await p.goto(URL0);
  await p.evaluate(async ativos => {
    localStorage.clear();
    const cat = await (await fetch('/data/catalogo.json')).json();
    cat.combos.forEach(c => (c.ativo = ativos.includes(c.id)));
    await new Promise((res, rej) => { const q = indexedDB.open('babuche-demo', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(cat, 'catalogo'); t.oncomplete = res; t.onerror = rej; }; });
  }, ativos);
}
const next = p => p.click('#wizNext');
async function tocaFuro(p, tag, k) {
  const b = await p.locator('#pair .alvo').nth(k).boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  if (tag === 'm') await p.touchscreen.tap(x, y); else await p.mouse.click(x, y);
  await p.waitForTimeout(250);
}

async function fluxo(p, tag) {
  await prepara(p, ['c-emb3']);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]');
  await p.click('#modelos [data-modelo="plataforma"]');
  await p.click('#swatches .swatch:has-text("Preto")');
  assert.match(await p.textContent('#stageBadge'), /Plataforma/);
  await p.screenshot({ path: `${SHOTS}/m-${tag}-1.png` });
  await next(p);
  await p.click('#clear');
  const pins = p.locator('#tray .pinbtn');
  for (let k = 0; k < 3; k++) { await tocaFuro(p, tag, k * 3); await pins.nth(k).click(); }
  assert.equal(await p.locator('#pins .placed').count(), 3);
  await p.screenshot({ path: `${SHOTS}/m-${tag}-2.png` });
  await next(p);
  await p.click('.szc[data-v="37/38"]');
  await next(p);
  await p.click('#outroPar');
  await p.click('#modelos [data-modelo="tradicional"]');
  await next(p); await p.click('#clear'); await next(p);
  await p.click('.szc[data-v="25/26"]');
  await next(p);
  await p.waitForTimeout(700);
  assert.equal(await p.locator('#pedido .pedido__par').count(), 2);
  assert.match(await p.textContent('#combosAplicados'), /3 botons emborrachados/);
  assert.equal((await p.textContent('#total')).replace(/\s/g, ' '), 'R$ 135,00');
  const msg = await p.evaluate(() => document.querySelector('#send')._msg);
  assert.match(msg, /Par 1/); assert.match(msg, /Par 2/); assert.match(msg, /Plataforma/);
  await p.screenshot({ path: `${SHOTS}/m-${tag}-4.png`, fullPage: false });
  const sw = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.ok(sw, 'rolagem horizontal');
  await p.click('#pedido [data-remover] >> nth=0');
  await p.click('#pedido [data-remover] >> nth=0');
  assert.equal(await p.getAttribute('#send', 'aria-disabled'), 'true');
}

async function linkV1(p) {
  await prepara(p, []);
  const t = Buffer.from(JSON.stringify({ c: 0, p: [['0-3', 'hello-kitty']], q: 1, s: [''] })).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await p.goto(`${URL0}?par=${t}#monte`); await p.waitForSelector('#modelos [data-modelo]');
  assert.match(await p.textContent('#stageBadge'), /Tradicional/);
  assert.equal(await p.locator('#pins .placed').count(), 1);
}

async function variosPares(p) {
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]');
  for (let k = 0; k < 2; k++) { await p.click('[data-go="3"]'); await p.click('#outroPar'); }
  await p.click('[data-go="3"]');
  assert.equal(await p.locator('#pedido .pedido__par').count(), 3);
  assert.match(await p.evaluate(() => document.querySelector('#send')._msg), /Nº não escolhido/);
  // editando o par 3, remove o par 1: continua no mesmo par (agora o 2º da lista)
  await p.click('#pedido [data-remover] >> nth=0');
  assert.equal(await p.evaluate(() => [...document.querySelectorAll('#pedido .pedido__par')].findIndex(li => li.classList.contains('is-atual'))), 1);
  await p.click('#pedido [data-remover] >> nth=0');
  await p.click('#pedido [data-remover] >> nth=0');
  assert.equal(await p.locator('#pins .placed').count(), 0, 'botons do par removido ficaram no palco');
}

async function semFuros(p) {
  await p.goto(URL0);
  await p.evaluate(async () => {
    localStorage.clear();
    const cat = await (await fetch('/data/catalogo.json')).json();
    cat.modelos[0].furos = [];
    await new Promise((res, rej) => { const q = indexedDB.open('babuche-demo', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(cat, 'catalogo'); t.oncomplete = res; t.onerror = rej; }; });
  });
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]');
  await next(p);
  assert.equal(await p.isVisible('#semFuros'), true);
  await next(p); await next(p);
  assert.equal(await p.locator('#pedido .pedido__par').count(), 1);
}

async function hero(p, tag) {
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now()); await p.waitForSelector('#babu.babu--foto image');
  assert.match(await p.getAttribute('#babu image', 'data-foto'), /base-3x4/);
  await p.waitForTimeout(2600);
  const n0 = await p.locator('#babuPins > g').count();
  assert.equal(n0, 0, 'topo abre sem boton nenhum');
  await p.click('#babu'); await p.waitForTimeout(300);
  assert.equal(await p.locator('#babuPins > g').count(), n0 + 1);
  const cor = () => p.getAttribute('#babu .palco image >> nth=-1', 'data-cor').catch(() => null);
  const antes = await cor();
  await p.click('#swatches .swatch:has-text("Verde")');
  assert.notEqual(await cor(), antes, 'topo acompanha a cor escolhida');
  assert.equal(await p.locator('.babu__eyes').count(), 0);
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
  await p.screenshot({ path: `${SHOTS}/hero-${tag}.png` });
}

async function furoEscolhido(p, tag) {
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]');
  await next(p); await p.click('#clear'); await p.waitForTimeout(500);
  const toque = k => tocaFuro(p, tag, k);
  const ult = await p.locator('#pair .alvo').count() - 1;
  // sem furo escolhido o boton não entra: aparece o aviso e os furos piscam
  await p.click('#tray .pinbtn >> nth=0'); await p.waitForTimeout(400);
  assert.equal(await p.locator('#pins .placed').count(), 0, 'sem furo, sem boton');
  assert.match(await p.textContent('#stageAcao'), /Primeiro toque no furo/);
  assert.equal(await p.isVisible('#stageTirar'), false, 'sem Tirar no aviso');
  assert.ok(await p.locator('#pair .alvo.is-aviso').count() > 0, 'furos vazios piscam');
  await p.click('#tabs [data-tab="letras"]');
  await p.fill('#letterInput', 'AB'); await p.press('#letterInput', 'Enter'); await p.waitForTimeout(300);
  assert.equal(await p.locator('#pins .placed').count(), 0, 'letra também pede o furo');
  await toque(2);
  await p.fill('#letterInput', 'AB'); await p.press('#letterInput', 'Enter'); await p.waitForTimeout(700);
  assert.equal(await p.locator('#pins .placed').count(), 2, 'nome começa no furo escolhido');
  assert.equal(await p.locator('#pins .placed[data-key="2"]').count(), 1);
  await p.click('#clear'); await p.waitForTimeout(500);
  await p.click('#tabs [role=tab] >> nth=0');
  await toque(ult);
  assert.equal(await p.isVisible('#stageAcao'), true, 'aviso de furo escolhido');
  assert.match(await p.textContent('#stageAcao'), /boton/);
  await p.click('#tray .pinbtn >> nth=0'); await p.waitForTimeout(700);
  assert.equal(await p.locator(`#pins .placed[data-key="${ult}"]`).count(), 1, 'boton foi pro furo tocado');
  assert.equal(await p.isVisible('#stageAcao'), false);
  // tocar no boton seleciona; tocar noutro furo muda ele de lugar
  await p.click(`#pins .placed[data-key="${ult}"]`, { force: true }); await p.waitForTimeout(250);
  assert.match(await p.textContent('#stageAcao'), /Tirar/);
  await toque(5); await p.waitForTimeout(700);
  assert.equal(await p.locator('#pins .placed[data-key="5"]').count(), 1, 'boton mudou de furo');
  assert.equal(await p.locator('#pins .placed').count(), 1);
  // tirar
  await p.click('#pins .placed[data-key="5"]', { force: true }); await p.waitForTimeout(250);
  await p.click('#stageTirar'); await p.waitForTimeout(600);
  assert.equal(await p.locator('#pins .placed').count(), 0);
}

async function nomesEBusca(p, tag) {
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]');
  await next(p); await p.waitForTimeout(400);
  const cortados = await p.$$eval('#tray .pinbtn span', ss => ss.filter(s => s.scrollWidth > s.clientWidth + 1 || s.scrollHeight > s.clientHeight + 1).map(s => s.textContent));
  assert.deepEqual(cortados, [], 'nomes inteiros');
  await p.fill('#buscaBoton', 'minnie');
  await p.waitForTimeout(200);
  const achados = await p.$$eval('#tray .pinbtn span', ss => ss.map(s => s.textContent));
  assert.ok(achados.length >= 2 && achados.every(n => /minnie/i.test(n)), 'busca: ' + achados);
  await p.click('#tray .pinbtn >> nth=0'); await p.waitForTimeout(300);
  await p.fill('#buscaBoton', 'xyzxyz'); await p.waitForTimeout(200);
  assert.match(await p.textContent('#tray'), /Nenhum boton/);
  await p.fill('#buscaBoton', ''); await p.waitForTimeout(200);
  assert.ok(await p.locator('#tray .pinbtn').count() > 2, 'volta pra aba');
}

async function fotoMontagem(ctx, tag) {
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  if (tag === 'm') await p.addInitScript(() => { navigator.canShare = () => true; navigator.share = async d => { window.__shared = { n: d.files.length, type: d.files[0].type, size: d.files[0].size, text: d.text }; }; });
  else await p.addInitScript(() => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; delete window.ClipboardItem; });
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]');
  await next(p); await next(p); await p.click('.szc[data-v="37/38"]'); await next(p); await p.fill('[name=nome]', 'Ana'); await p.waitForTimeout(700);
  assert.equal(await p.isVisible('#fotoPedido'), true);
  if (tag === 'm') {
    await p.click('#fotoPedido');
    const r = await p.waitForFunction(() => window.__shared, null, { timeout: 15000 }).then(h => h.jsonValue());
    assert.equal(r.n, 1); assert.equal(r.type, 'image/png'); assert.ok(r.size > 40000, 'imagem de verdade: ' + r.size); assert.match(r.text, /Nome:\* Ana/, 'pedido vai junto da foto');
  } else {
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.click('#fotoPedido')]);
    assert.match(dl.suggestedFilename(), /\.png$/);
    const fs = require('fs'); const f = `${SHOTS}/montagem.png`; await dl.saveAs(f);
    const buf = fs.readFileSync(f); assert.equal(buf.readUInt32BE(16), 1080, 'largura 1080');
  }
  // o link da mensagem abre direto na foto
  const link = await p.evaluate(() => document.querySelector('#send')._msg.match(/https?:\S+foto=1\S*/)[0]);
  await p.evaluate(() => localStorage.clear()); await p.goto(link);
  await p.waitForFunction(() => document.querySelector('#verPedido').open && document.querySelector('#verFoto').naturalWidth === 1080, null, { timeout: 15000 });
  await p.waitForTimeout(600); await p.screenshot({ path: `${SHOTS}/link-${tag}.png` });
  await p.click('#verFechar'); assert.equal(await p.isVisible('#verPedido'), false);
  assert.deepEqual(errs, []);
  await p.close();
}

async function comecoLiso(p, tag) {
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]'); await p.waitForTimeout(900);
  const total = async () => (await p.textContent('#total')).replace(/\s/g, ' ');
  assert.equal(await total(), 'R$ 55,00', 'começa no preço anunciado');
  assert.equal(await p.locator('#pins .placed').count(), 0);
  await p.click('#verExemplo'); await p.waitForTimeout(900);
  assert.equal(await p.locator('#pins .placed').count(), 6, 'exemplo com 6 botons');
  assert.match(await p.textContent('#verExemplo'), /Voltar/);
  await p.click('#verExemplo'); await p.waitForTimeout(900);
  assert.equal(await p.locator('#pins .placed').count(), 0, 'volta pra lisa');
  assert.equal(await total(), 'R$ 55,00');
  // exemplo que ficou salvo não volta quando reabre o site
  await p.click('#verExemplo'); await p.waitForTimeout(700);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]'); await p.waitForTimeout(900);
  assert.equal(await p.locator('#pins .placed').count(), 0, 'reabre sem boton'); assert.equal(await p.isVisible('#continuar'), false); assert.equal(await total(), 'R$ 55,00');
  // boton da pessoa nunca é trocado pelo exemplo
  await next(p); await p.waitForTimeout(500);
  await tocaFuro(p, tag, 2); await p.click('#tray .pinbtn >> nth=0'); await p.waitForTimeout(500);
  await p.click('[data-go="0"]'); await p.waitForTimeout(500);
  assert.equal(await p.isVisible('#verExemplo'), false);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]'); await p.waitForTimeout(900);
  assert.equal(await p.locator('#pins .placed').count(), 0, 'reabre sempre vazio'); assert.equal(await total(), 'R$ 55,00');
  // recarregar de novo, ou só olhar o exemplo, não perde o que estava guardado
  await p.click('#verExemplo'); await p.waitForTimeout(500);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]'); await p.waitForTimeout(900);
  await p.click('#continuar'); await p.waitForTimeout(500);
  assert.equal(await p.locator('#pins .placed').count(), 1, 'continuar traz a montagem de volta');
  assert.equal(await p.isVisible('#continuar'), false);
}

async function vitrineCurta(p, tag) {
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now()); await p.waitForSelector('.stk', { state: 'attached' });
  const vis = () => p.$$eval('.stk', l => l.filter(x => x.offsetParent).length);
  const todas = await p.locator('.stk').count();
  if (tag === 'd') { assert.equal(await vis(), todas); assert.equal(await p.isVisible('#maisVitrine'), false); return; }
  assert.equal(await vis(), 4);
  await p.locator('#maisVitrine').scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
  await p.click('#maisVitrine'); await p.waitForTimeout(400);
  assert.equal(await vis(), todas); assert.equal(await p.isVisible('#maisVitrine'), false);
  await p.goto(URL0 + '?r=' + Date.now()); await p.waitForSelector('.stk', { state: 'attached' });
  await p.locator('.filters').scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
  const esperado = await p.locator('.stk[data-tags~="personagens"]').count();
  await p.click('.fchip[data-f="personagens"]'); await p.waitForTimeout(1500);
  assert.equal(await vis(), esperado, 'filtro mostra todas do tema');
}

async function leveza(p, tag) {
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now()); await p.waitForSelector('#babu.babu--foto image');
  await p.evaluate(() => document.querySelector('#verExemplo').click());
  await p.waitForTimeout(4500);
  assert.equal(await p.locator('#babu image[filter], #pair image[filter]').count(), 0, 'imagens prontas, sem efeito ao vivo');
  assert.equal(await p.locator('#pair .palco image').count(), 1, 'uma foto só no palco');
  const rodando = () => p.evaluate(() => gsap.globalTimeline.getChildren(true, true, false).filter(t => t.repeat() === -1 && !t.paused()).length);
  assert.ok(await rodando() > 0, 'topo continua com vida');
  await p.evaluate(() => scrollTo({ top: document.querySelector('#precos').offsetTop + 200, behavior: 'instant' })); await p.waitForTimeout(1200);
  assert.equal(await rodando(), 0, 'nada anima fora da tela');
}

async function verDePerto(p, tag) {
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]');
  assert.equal(await p.isVisible('#verPe'), false, 'só no passo dos botons');
  await next(p); await p.waitForTimeout(900);
  const dist = () => p.evaluate(() => { const r = k => document.querySelectorAll('#pair .alvo')[k].getBoundingClientRect(), a = r(13), b = r(17); return Math.hypot(a.x - b.x, a.y - b.y); });
  const d1 = await dist();
  await p.click('#verPe [data-pe="1"]'); await p.waitForTimeout(700);
  assert.ok(await dist() > d1 * 1.8, 'aproxima o pé direito');
  const dentro = await p.evaluate(() => { const s = document.querySelector('#pair').getBoundingClientRect(); return [...document.querySelectorAll('#pair .alvo')].slice(8).every(a => { const r = a.getBoundingClientRect(); return r.left >= s.left && r.right <= s.right && r.top >= s.top && r.bottom <= s.bottom; }); });
  assert.ok(dentro, 'todos os furos do pé aparecem');
  assert.ok(await p.evaluate(() => { const b = document.querySelector('#verPe').getBoundingClientRect(), s = document.querySelector('#pair').getBoundingClientRect(); return b.top >= s.bottom - 1 || b.bottom <= s.top + 6; }), 'barra não cobre a babuche');
  for (const k of [13, 17]) { await tocaFuro(p, tag, k); await p.click(`#tray .pinbtn >> nth=${k % 5}`); await p.waitForTimeout(700); assert.equal(await p.locator(`#pins .placed[data-key="${k}"]`).count(), 1, 'toque certo com zoom'); }
  await p.screenshot({ path: `${SHOTS}/perto-${tag}.png` });
  await p.click('[data-go="2"]'); await p.waitForTimeout(700);
  assert.ok(Math.abs(await dist() - d1) < 2, 'volta a mostrar os dois pés');
}

async function precos(p, tag) {
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now() + '#precos'); await p.waitForSelector('#precoModelos .ptag');
  const nomes = await p.$$eval('#precoModelos .ptag__name', ns => ns.map(n => n.textContent.trim()));
  assert.deepEqual(nomes, ['Tradicional', 'Plataforma', 'Marca Costa']);
  assert.match(await p.textContent('#precoModelos'), /R\$ 55[\s\S]*R\$ 70/);
  assert.equal(await p.locator('text=consulte no WhatsApp').count(), 0, 'aviso velho saiu');
  assert.equal(await p.isVisible('#promos'), false, 'sem combo ligado, sem promoções');
  await prepara(p, ['c-trad3', 'c-emb3']);
  await p.goto(URL0 + '?r=' + Date.now() + '#precos'); await p.waitForSelector('#promos li');
  assert.equal(await p.locator('#promos li').count(), 2);
  assert.match(await p.textContent('#promos'), /3 pares de Tradicional por R\$ 100/);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral');
  for (const sel of ['#precoModelos', '.tags--3', '#promos']) { await p.locator(sel).scrollIntoViewIfNeeded(); await p.waitForTimeout(1400); }
  assert.ok(await p.$$eval('#precos .ptag', ts => ts.every(t => getComputedStyle(t).opacity === '1')), 'cartões aparecem ao rolar');
  await p.locator('#precos').screenshot({ path: `${SHOTS}/precos-${tag}.png` });
}

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  for (const [tag, vp] of [['m', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }], ['d', { viewport: { width: 1440, height: 900 } }]]) {
    const ctx = await b.newContext(vp); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await fluxo(p, tag);
    await linkV1(p);
    await variosPares(p);
    await semFuros(p);
    await furoEscolhido(p, tag);
    await nomesEBusca(p, tag);
    await comecoLiso(p, tag);
    await vitrineCurta(p, tag);
    await leveza(p, tag);
    await verDePerto(p, tag);
    await precos(p, tag);
    await fotoMontagem(ctx, tag);
    await hero(p, tag);
    assert.deepEqual(errs, []);
    console.log(tag, 'ok');
    await ctx.close();
  }
  await b.close();
})().catch(e => { console.error('FALHOU:', e.message); process.exit(1); });
