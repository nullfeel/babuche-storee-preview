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
const escolhidos = p => p.locator('#escolhidos .esc').count();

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
  for (let k = 0; k < 3; k++) await pins.nth(k).click();
  assert.equal(await escolhidos(p), 3);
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
  assert.match(msg, /Botons: .+, .+, .+/); assert.match(msg, /foto pra eu aprovar/); assert.doesNotMatch(msg, /Pé (esquerdo|direito)|https?:/);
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
  assert.equal(await escolhidos(p), 1);
}

async function variosPares(p) {
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]');
  // par em branco não entra no pedido: cada par ganha um boton (e fica sem número)
  const comBoton = async () => { await p.click('[data-go="1"]'); await p.click('#tray .pinbtn >> nth=0'); await p.click('[data-go="3"]'); };
  for (let k = 0; k < 2; k++) { await comBoton(); await p.click('#outroPar'); }
  await comBoton();
  assert.equal(await p.locator('#pedido .pedido__par').count(), 3);
  assert.match(await p.evaluate(() => document.querySelector('#send')._msg), /Nº não escolhido/);
  // editando o par 3, remove o par 1: continua no mesmo par (agora o 2º da lista)
  await p.click('#pedido [data-remover] >> nth=0');
  assert.equal(await p.evaluate(() => [...document.querySelectorAll('#pedido .pedido__par')].findIndex(li => li.classList.contains('is-atual'))), 1);
  await p.click('#pedido [data-remover] >> nth=0');
  await p.click('#pedido [data-remover] >> nth=0');
  assert.equal(await escolhidos(p), 0, 'botons do par removido ficaram na lista');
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

async function botons(p, tag) {
  await p.goto(URL0);
  await p.evaluate(async () => {
    localStorage.clear();
    const cat = await (await fetch('/data/catalogo.json')).json();
    cat.modelos[0].maxBotons = 4;
    await new Promise((res, rej) => { const q = indexedDB.open('babuche-demo', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(cat, 'catalogo'); t.oncomplete = res; t.onerror = rej; }; });
  });
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]');
  await next(p); await p.waitForTimeout(400);
  assert.equal(await p.locator('#pair, .alvo, #verPe, #stageAcao').count(), 0, 'sem furos no montador');
  const b0 = p.locator('#tray .pinbtn >> nth=0');
  await b0.click(); await b0.click();
  assert.equal(await escolhidos(p), 2, 'tocar de novo põe outro igual');
  assert.equal((await p.textContent('#tray .pinbtn >> nth=0')).includes('2×'), true, 'contador no boton');
  assert.match(await p.textContent('#stageCount'), /2 de 4 botons/);
  await p.click('#tabs [data-tab="letras"]');
  await p.fill('#letterInput', 'ANA'); await p.press('#letterInput', 'Enter'); await p.waitForTimeout(300);
  assert.equal(await escolhidos(p), 4, 'o nome entra até o limite');
  assert.match(await p.textContent('#toast'), /coube/);
  await p.click('#tabs [role=tab] >> nth=0');
  await p.click('#tray .pinbtn >> nth=1'); await p.waitForTimeout(200);
  assert.equal(await escolhidos(p), 4, 'não passa do limite');
  assert.match(await p.textContent('#toast'), /cabem até 4/);
  await p.click('#escolhidos [data-tirar="0"]'); await p.waitForTimeout(200);
  assert.equal(await escolhidos(p), 3);
  await p.click('[data-go="3"]'); await p.fill('[name=nome]', 'Ana'); await p.waitForTimeout(500);
  const msg = await p.evaluate(() => document.querySelector('#send')._msg);
  assert.match(msg, /Botons: [^\n]*letras AN/);
  await p.screenshot({ path: `${SHOTS}/botons-${tag}.png` });
}

async function catalogo(p, tag) {
  await p.goto(URL0);
  await p.evaluate(async () => {
    localStorage.clear();
    const cat = await (await fetch('/data/catalogo.json')).json();
    cat.modelos[0].marca = 'Kenner'; cat.modelos[1].marca = 'Rider'; cat.modelos[2].marca = 'kenner';
    cat.modelos[1].cores[2].esgotada = true;
    await new Promise((res, rej) => { const q = indexedDB.open('babuche-demo', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(cat, 'catalogo'); t.oncomplete = res; t.onerror = rej; }; });
  });
  await p.goto(URL0 + '?r=' + Date.now() + '#catalogo'); await p.waitForSelector('#catLista .catc');
  const vis = () => p.$$eval('#catLista .catc', l => l.filter(x => !x.hidden).length);
  assert.equal(await p.locator('#catLista .catc').count(), 23, 'uma por cor que tem');
  assert.equal(await vis(), 8, 'começa com 8');
  assert.deepEqual(await p.$$eval('#catFiltros .fchip', l => l.map(x => x.textContent)), ['Todas', 'Kenner', 'Rider']);
  await p.click('#catFiltros [data-cf="rider"]'); await p.waitForTimeout(300);
  assert.equal(await vis(), 7);
  await p.click('#catFiltros [data-cf=""]'); await p.click('#catMais'); await p.waitForTimeout(300);
  assert.equal(await vis(), 23);
  await p.waitForFunction(() => document.querySelector('#catLista .catc img').naturalWidth > 0, null, { timeout: 10000 });
  await p.locator('#catLista').screenshot({ path: `${SHOTS}/catalogo-${tag}.png` });
  await p.click('#catLista .catc:has-text("Rider") >> nth=1'); await p.waitForTimeout(900);
  assert.match(await p.textContent('#stageBadge'), /Plataforma · Rosa bebê/);
  assert.equal(await p.isVisible('#tray'), true, 'vai direto pros botons');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral');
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
  assert.equal(await escolhidos(p), 1, 'boton da busca entra');
  await p.fill('#buscaBoton', 'xyzxyz'); await p.waitForTimeout(200);
  assert.match(await p.textContent('#tray'), /Nenhum boton/);
  await p.fill('#buscaBoton', ''); await p.waitForTimeout(200);
  assert.ok(await p.locator('#tray .pinbtn').count() > 2, 'volta pra aba');
}

async function comecoLiso(p, tag) {
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]'); await p.waitForTimeout(900);
  const total = async () => (await p.textContent('#total')).replace(/\s/g, ' ');
  assert.equal(await total(), 'R$ 55,00', 'começa no preço anunciado');
  assert.equal(await escolhidos(p), 0);
  assert.equal(await p.locator('#verExemplo').count(), 0, 'sem exemplo de furos');
  await next(p); await p.waitForTimeout(400);
  await p.click('#tray .pinbtn >> nth=0'); await p.waitForTimeout(400);
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]'); await p.waitForTimeout(900);
  assert.equal(await escolhidos(p), 0, 'reabre sempre vazio'); assert.equal(await total(), 'R$ 55,00');
  await p.goto(URL0 + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#modelos [data-modelo]'); await p.waitForTimeout(900);
  await p.click('#continuar'); await p.waitForTimeout(500);
  assert.equal(await escolhidos(p), 1, 'continuar traz a escolha de volta');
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
  await p.locator('#vitrine .filters').scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
  const esperado = await p.locator('.stk[data-tags~="personagens"]').count();
  await p.click('.fchip[data-f="personagens"]'); await p.waitForTimeout(1500);
  assert.equal(await vis(), esperado, 'filtro mostra todas do tema');
}

async function leveza(p, tag) {
  await prepara(p, []);
  await p.goto(URL0 + '?r=' + Date.now()); await p.waitForSelector('#babu.babu--foto image');
  await p.waitForTimeout(4500);
  assert.equal(await p.locator('#babu image[filter]').count(), 0, 'imagens prontas, sem efeito ao vivo');
  assert.match(await p.getAttribute('#stageFoto', 'src'), /^blob:/, 'foto do montador já pintada');
  const rodando = () => p.evaluate(() => gsap.globalTimeline.getChildren(true, true, false).filter(t => t.repeat() === -1 && !t.paused()).length);
  assert.ok(await rodando() > 0, 'topo continua com vida');
  await p.evaluate(() => scrollTo({ top: document.querySelector('#precos').offsetTop + 200, behavior: 'instant' })); await p.waitForTimeout(1200);
  assert.equal(await rodando(), 0, 'nada anima fora da tela');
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
    await botons(p, tag);
    await catalogo(p, tag);
    await nomesEBusca(p, tag);
    await comecoLiso(p, tag);
    await vitrineCurta(p, tag);
    await leveza(p, tag);
    await precos(p, tag);
    await hero(p, tag);
    assert.deepEqual(errs, []);
    console.log(tag, 'ok');
    await ctx.close();
  }
  await b.close();
})().catch(e => { console.error('FALHOU:', e.message); process.exit(1); });
