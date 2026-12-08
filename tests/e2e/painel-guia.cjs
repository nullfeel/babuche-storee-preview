// e2e: modelo em etapas (foto, cores com foto, preço com marca e limite de botons), primeiro acesso guiado. node tests/e2e/painel-guia.cjs
const { chromium } = require(process.env.HOME + '/SuaVez/automacao/node_modules/playwright-core');
const assert = require('assert/strict');
const SHOTS = process.env.SHOTS || '/tmp', U = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  for (const [tag, vp] of [['m', { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }], ['d', { viewport: { width: 1440, height: 900 } }]]) {
    const ctx = await b.newContext(vp), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); let aceita = true; p.on('dialog', d => (aceita ? d.accept() : d.dismiss()));
    const shot = n => p.screenshot({ path: `${SHOTS}/g-${tag}-${n}.png` });
    const cabe = async () => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('dialog[open]')].every(d => d.scrollWidth <= d.clientWidth + 1)), 'sem rolagem lateral');
    await p.goto(U + 'painel/'); await p.waitForSelector('#iniPassos button');

    // modelo novo: anda pelas etapas e o erro leva à etapa certa
    await p.click('.tabbar [data-go="precos"]'); await p.$$eval('[data-bloco]', l => l.forEach(x => (x.open = true))); await p.click('#newModelo'); await p.waitForTimeout(500);
    const etapa = () => p.getAttribute('.metapas [aria-current=step]', 'data-etapa');
    assert.equal(await etapa(), '0'); assert.equal(await p.locator('#furosBox').count(), 0, 'sem etapa de furos'); await shot('foto'); await cabe();
    await p.click('[data-etapa="2"]'); await p.click('#modeloForm [type=submit]'); await p.waitForTimeout(200);
    assert.equal(await etapa(), '0', 'sem foto volta pra foto');
    await p.setInputFiles('#modeloFoto', __dirname + '/../../img/modelos/base-3x4.webp');
    await p.waitForFunction(() => document.querySelector('#busy').hidden && !document.querySelector('#modeloPrevia').hidden);
    await p.click('#mProximo'); assert.equal(await etapa(), '1');
    // cores: a foto da cor fica com o fundo, do jeito que foi tirada
    await shot('cores'); await cabe();
    await p.setInputFiles('.cor-row [data-cor-foto] >> nth=0', __dirname + '/../../img/b04.jpg');
    await p.waitForFunction(() => document.querySelector('#busy').hidden && document.querySelector('.cor-row .cor-foto img'));
    await p.click('#mProximo'); assert.equal(await etapa(), '2'); await shot('preco'); await cabe();
    assert.equal(await p.inputValue('#modeloForm [name=maxBotons]'), '12');
    await p.fill('#modeloForm [name=maxBotons]', '10'); await p.fill('#modeloForm [name=marca]', 'Kenner');
    await p.click('#modeloForm [type=submit]'); await p.waitForTimeout(200); assert.equal(await etapa(), '2', 'sem nome volta pro nome');
    await p.fill('#modeloForm [name=nome]', 'Teste'); await p.click('#modeloForm [type=submit]'); await p.waitForSelector('#modeloSheet:not([open])', { state: 'attached' });
    assert.equal(await p.locator('#modelList .mcard:has-text("Kenner · 1 cores · 1 com foto")').count(), 1);
    const novo = await p.evaluate(() => new Promise(ok => { const q = indexedDB.open('babuche-demo', 1); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('catalogo'); g.onsuccess = () => ok(g.result.modelos.find(m => m.nome === 'Teste')); }; }));
    assert.equal(novo.maxBotons, 10); assert.equal(novo.marca, 'Kenner'); assert.equal(novo.tingir, false, 'foto com fundo não é pintada'); assert.match(novo.cores[0].foto, /^data:image/);

    // guia
    await p.click('.tabbar [data-go="inicio"]'); assert.match(await p.textContent('#guiaComecar'), /Começar/);
    await p.click('#guiaComecar'); assert.match(await p.textContent('#guia'), /Passo 1 de 6/); assert.equal(await p.evaluate(() => document.activeElement.name), 'whatsapp'); await shot('guia1'); await cabe();
    await p.fill('[name=whatsapp]', '19988887777'); await p.click('#priceForm [type=submit]');
    await p.waitForSelector('#guia.is-feito'); await shot('guia2'); await p.click('#guiaProximo');
    assert.match(await p.textContent('#guia'), /Passo 2 de 6/); assert.equal(await p.isVisible('[data-assunto=entrega]'), true); await shot('guia3'); await cabe();
    await p.reload(); await p.waitForSelector('#guia:not([hidden])'); assert.match(await p.textContent('#guia'), /Passo 2 de 6/, 'continua depois de recarregar');
    for (let i = 0; i < 4; i++) await p.click('#guiaProximo');
    assert.match(await p.textContent('#guia'), /Passo 6 de 6/); await p.click('#guiaProximo'); await p.waitForTimeout(200);
    assert.equal(await p.isVisible('#guia'), false); assert.equal(await p.isVisible('#iniPassos'), true); assert.match(await p.textContent('#guiaComecar'), /Continuar/); await shot('fim');
    await p.click('#guiaComecar'); await p.click('#guiaSair'); assert.equal(await p.isVisible('#guia'), false);
    assert.deepEqual(errs, []); console.log('guia', tag, 'ok'); await ctx.close();
  }
  await b.close();
})().catch(e => { console.error('FALHOU:', e.stack.slice(0, 900)); process.exit(1); });
