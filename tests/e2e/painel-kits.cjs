// e2e: kits de botons no painel (foto, nome, quantidade, preço) chegando no site. node tests/e2e/painel-kits.cjs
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

    await p.goto(U + 'painel/#precos'); await p.waitForSelector('[data-bloco]'); await p.waitForTimeout(400);
    assert.deepEqual(await p.$$eval('[data-bloco]', l => l.map(x => x.dataset.bloco)), ['precos', 'modelos', 'kits', 'combos', 'avaliacoes']);
    assert.match(await p.textContent('[data-bloco=kits] summary'), /Kits de botons/);
    await p.click('[data-bloco=kits] summary');
    assert.match(await p.textContent('[data-bloco=kits] .sub'), /Foto do kit, quantos botons vêm e o preço\./);
    assert.equal(await p.locator('#kitList .combo-row').count(), 0);
    await shot(p, 'lista-vazia'); await cabe(p);

    // validações
    await p.click('#newKit');
    assert.equal(await p.getAttribute('#kitFotoIn', 'accept'), 'image/*'); assert.equal(await p.getAttribute('#kitForm [name=nome]', 'maxlength'), '40');
    assert.equal(await p.getAttribute('#kitForm [name=descricao]', 'maxlength'), '60'); assert.equal(await p.isChecked('#kitForm [name=ativo]'), true);
    assert.equal(await p.locator('#kitForm .money-field [name=preco]').count(), 1);
    await p.click('#kitForm [type=submit]'); assert.equal((await p.textContent('#kitErr')).trim(), 'Coloque a foto do kit.');
    await p.setInputFiles('#kitFotoIn', __dirname + '/../../img/b01.jpg'); await p.waitForSelector('#kitPrevia:not([hidden])');
    await p.click('#kitForm [type=submit]'); assert.equal((await p.textContent('#kitErr')).trim(), 'Dê um nome pro kit.');
    await p.fill('#kitForm [name=nome]', 'Kit Natal');
    await p.click('#kitForm [type=submit]'); assert.equal((await p.textContent('#kitErr')).trim(), 'Quantos botons vêm no kit?');
    await p.fill('#kitForm [name=qtd]', '6');
    await p.click('#kitForm [type=submit]'); assert.equal((await p.textContent('#kitErr')).trim(), 'Coloque o preço do kit.');
    await p.fill('#kitForm [name=preco]', '25'); await p.fill('#kitForm [name=descricao]', 'Hello Kitty, laço e coração');
    await shot(p, 'folha'); await cabe(p);
    await p.click('#kitForm [type=submit]'); await p.waitForSelector('#kitSheet:not([open])', { state: 'attached' });
    assert.equal(await p.locator('#kitList .combo-row').count(), 1);
    const linha = await p.textContent('#kitList .combo-row'); assert.match(linha, /Kit Natal/); assert.match(linha, /6 botons · R\$ 25/);
    assert.equal(await p.locator('#kitList .combo-row img').count(), 1);
    await p.waitForTimeout(2500); await p.addStyleTag({ content: '.tabbar, #toast { display: none !important }' }); await p.locator('[data-bloco=kits]').screenshot({ path: `${SHOTS}/k-${tag}-lista.png` }); await cabe(p);

    // site
    await s.goto(U + '?r=' + Date.now()); await s.waitForSelector('#swatches .swatch'); await s.waitForTimeout(600);
    assert.equal(await s.locator('#botons [data-aba=kits]').count(), 1, 'aba de kits no site');
    const card = s.locator('#botons [data-kit]'); assert.equal(await card.count(), 1);
    const t = await card.textContent(); assert.match(t, /Kit Natal/); assert.match(t, /R\$\s?25/); assert.match(t, /6 botons/);

    // editar mantém os dados
    await p.click('#kitList [data-edit]');
    assert.equal(await p.inputValue('#kitForm [name=nome]'), 'Kit Natal'); assert.equal(await p.inputValue('#kitForm [name=qtd]'), '6');
    assert.equal(await p.inputValue('#kitForm [name=preco]'), '25'); assert.equal(await p.locator('#kitPrevia:not([hidden])').count(), 1);
    await p.click('#kitSheet [data-close]');

    // desligar some do site
    await p.locator('#kitList .switch').click(); await p.waitForTimeout(400);
    await s.goto(U + '?r=' + Date.now()); await s.waitForSelector('#swatches .swatch'); await s.waitForTimeout(500);
    assert.equal(await s.locator('#botons [data-aba=kits]').count(), 0, 'kit desligado some');
    await p.locator('#kitList .switch').click(); await p.waitForTimeout(400);
    await s.goto(U + '?r=' + Date.now()); await s.waitForSelector('#swatches .swatch'); await s.waitForTimeout(500);
    assert.equal(await s.locator('#botons [data-kit]').count(), 1, 'ligado de novo volta');

    // apagar
    await p.click('#kitList [data-edit]'); await p.click('#apagarKit'); await p.waitForSelector('#kitSheet:not([open])', { state: 'attached' });
    assert.equal(await p.locator('#kitList .combo-row').count(), 0);
    await s.goto(U + '?r=' + Date.now()); await s.waitForSelector('#swatches .swatch'); await s.waitForTimeout(500);
    assert.equal(await s.locator('#botons [data-aba=kits]').count(), 0);
    assert.deepEqual(errs, []); console.log('kits', tag, 'ok'); await ctx.close();
  }
  await b.close();
})().catch(e => { console.error('FALHOU:', e.stack.slice(0, 900)); process.exit(1); });
