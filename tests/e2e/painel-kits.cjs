// e2e: aba Loja em blocos, preço sem campo falso, kits e avaliações chegando no site. node tests/e2e/painel-kits.cjs
const { chromium } = require(process.env.HOME + '/SuaVez/automacao/node_modules/playwright-core');
const assert = require('assert/strict');
const SHOTS = process.env.SHOTS || '/tmp', U = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  for (const [tag, vp] of [['m', { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }], ['d', { viewport: { width: 1440, height: 900 } }]]) {
    const ctx = await b.newContext(vp), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
    const shot = (q, n) => q.screenshot({ path: `${SHOTS}/k-${tag}-${n}.png` });
    const cabe = async q => assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('dialog[open]')].every(d => d.scrollWidth <= d.clientWidth + 1)), 'sem rolagem lateral');
    const s = await ctx.newPage(); s.on('pageerror', e => errs.push('site ' + e.message)); s.on('dialog', d => d.accept());
    await s.goto(U); await s.waitForSelector('#swatches .swatch');
    assert.equal(await s.locator('#avaliacoes:visible').count(), 0); assert.equal(await s.isVisible('#kits'), false);

    await p.goto(U + 'painel/#precos'); await p.waitForSelector('[data-bloco]'); await p.waitForTimeout(400);
    assert.deepEqual(await p.$$eval('[data-bloco]', l => l.map(x => x.dataset.bloco)), ['precos', 'modelos', 'kits', 'combos', 'avaliacoes']);
    assert.equal(await p.locator('#priceForm [name=babuche]').count(), 0); await shot(p, 'loja'); await cabe(p);
    await p.click('[data-bloco=precos] summary'); await p.fill('#priceForm [name=emb]', '6'); await p.click('#priceForm [type=submit]'); await p.waitForSelector('#toast.is-on');

    // kit
    await p.click('[data-bloco=kits] summary'); await p.click('#newKit');
    await p.click('#kitForm [type=submit]'); assert.equal(await p.locator('#kitSheet[open]').count(), 1, 'sem nome não salva');
    await p.fill('#kitForm [name=nome]', 'Kit Laços'); await p.click('#kitForm [type=submit]'); assert.equal(await p.locator('#kitSheet[open]').count(), 1, 'sem boton não salva');
    await p.click('#kitCores [data-cor="Preto"]');
    const n = () => p.locator('#kitPalco .kit-boton').count();
    await p.click('#kitPins button >> nth=0'); assert.equal(await n(), 1); await p.click('#kitPins button >> nth=1'); assert.equal(await n(), 2, 'anda pro próximo furo sozinho');
    await p.fill('#kitLetra', 'm'); await p.click('#kitPorLetra'); assert.equal(await n(), 3);
    const c = await p.locator('#kitPalco .kit-boton >> nth=0').boundingBox(); await p.mouse.click(c.x + c.width / 2, c.y + c.height / 2); await p.click('#kitTirar'); assert.equal(await n(), 2);
    assert.match(await p.textContent('#kitPreco'), /R\$/); await p.locator('#kitPalco').scrollIntoViewIfNeeded(); await shot(p, 'kit'); await cabe(p);
    await p.click('#kitForm [type=submit]'); await p.waitForSelector('#kitSheet:not([open])', { state: 'attached' });
    assert.equal(await p.locator('#kitList .combo-row').count(), 1);

    // avaliação
    await p.click('[data-bloco=avaliacoes] summary'); await p.click('#newAva'); await p.fill('#avaForm [name=nome]', 'Cliente <b>Teste</b>'); await p.fill('#avaForm [name=texto]', 'Texto de teste da avaliação.');
    await p.setInputFiles('#avaFoto', __dirname + '/../../img/b04.jpg'); await p.waitForSelector('#avaPrevia:not([hidden])'); await shot(p, 'ava'); await cabe(p);
    await p.click('#avaForm [type=submit]'); await p.waitForSelector('#avaSheet:not([open])', { state: 'attached' });
    // salvar a aba Site não apaga kit nem avaliação
    await p.click('.tabbar [data-go="site"]'); await p.click('#siteForm [type=submit]'); await p.waitForTimeout(500);

    // site
    await s.goto(U + '?r=' + Date.now()); await s.waitForSelector('#kits li button'); await s.waitForTimeout(900);
    assert.equal(await s.locator('#pins .placed').count(), 0, 'montador continua abrindo vazio');
    assert.equal((await s.textContent('#avaliacoes b')).trim(), 'Cliente <b>Teste</b>'); assert.equal(await s.locator('#avaliacoes img').count(), 1);
    await s.locator('#kits').scrollIntoViewIfNeeded(); await s.waitForTimeout(700); await shot(s, 'site-kits'); await cabe(s);
    await s.click('#kits li button'); await s.waitForTimeout(900);
    assert.equal(await s.locator('#pins .placed').count(), 2); assert.match(await s.textContent('#stageBadge'), /Preto/); await shot(s, 'site-kit');
    await s.click('[data-go="3"]'); await s.waitForTimeout(400); assert.equal(await s.locator('#pedido .pedido__par').count(), 1);
    await s.locator('#avaliacoes').scrollIntoViewIfNeeded(); await s.waitForTimeout(1200); await s.locator('#avaliacoes').screenshot({ path: `${SHOTS}/k-${tag}-site-ava.png` });

    // desligar e apagar somem do site
    await p.click('.tabbar [data-go="precos"]');
    if (!await p.isVisible('#kitList')) await p.click('[data-bloco=kits] summary');
    await p.locator('#kitList .switch').click(); await p.waitForTimeout(300);
    if (!await p.isVisible('#avaList')) await p.click('[data-bloco=avaliacoes] summary');
    await p.click('#avaList [data-edit]'); await p.click('#apagarAva'); await p.waitForTimeout(400);
    await s.goto(U + '?r=' + Date.now()); await s.waitForSelector('#swatches .swatch'); await s.waitForTimeout(400);
    assert.equal(await s.isVisible('#kits'), false); assert.equal(await s.locator('#avaliacoes:visible').count(), 0);
    assert.deepEqual(errs, []); console.log('kits', tag, 'ok'); await ctx.close();
  }
  await b.close();
})().catch(e => { console.error('FALHOU:', e.stack.slice(0, 900)); process.exit(1); });
