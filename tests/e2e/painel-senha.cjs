// e2e do botão Trocar senha (modo demonstração). node tests/e2e/painel-senha.cjs
const { chromium } = require(process.env.HOME + '/SuaVez/automacao/node_modules/playwright-core');
const assert = require('assert/strict');
const SHOTS = process.env.SHOTS || '/tmp', U = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  for (const [tag, vp] of [['m', { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }], ['d', { viewport: { width: 1440, height: 900 } }]]) {
    const ctx = await b.newContext(vp), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(U + 'painel/'); await p.waitForSelector('#iniPassos button'); await p.waitForTimeout(500);
    assert.equal(await p.isVisible('#trocarSenha'), true, 'botão aparece no topo');
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'topo cabe na tela');
    await p.click('#trocarSenha'); assert.equal(await p.locator('#senhaDlg[open]').count(), 1);
    await p.fill('[name=nova]', 'babuche1'); await p.fill('[name=repetida]', 'babuche2'); await p.click('#senhaForm [type=submit]');
    assert.match(await p.textContent('#senhaErr'), /iguais/); assert.equal(await p.locator('#senhaDlg[open]').count(), 1, 'fica aberto no erro');
    await p.screenshot({ path: `${SHOTS}/senha-${tag}.png` });
    await p.fill('[name=repetida]', 'babuche1'); await p.click('#senhaForm [type=submit]'); await p.waitForTimeout(300);
    assert.equal(await p.locator('#senhaDlg[open]').count(), 0, 'fecha ao salvar');
    assert.match(await p.textContent('#toast'), /Senha trocada/);
    await p.click('#trocarSenha'); assert.equal(await p.inputValue('[name=nova]'), '', 'abre limpo'); assert.equal(await p.textContent('#senhaErr'), '');
    assert.deepEqual(errs, []); await ctx.close();
  }
  await b.close(); console.log('senha ok');
})().catch(e => { console.error(e); process.exit(1); });
