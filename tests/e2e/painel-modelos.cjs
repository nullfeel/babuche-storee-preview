// e2e do painel: modelos (cor, preço, furo) e combos, refletindo no site. node tests/e2e/painel-modelos.cjs
const { chromium } = require(process.env.HOME + '/SuaVez/automacao/node_modules/playwright-core');
const assert = require('assert/strict');
const SHOTS = process.env.SHOTS || '/tmp';
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  await p.goto('http://localhost:8765/painel/');
  await p.evaluate(() => new Promise(r => { localStorage.clear(); const q = indexedDB.deleteDatabase('babuche-demo'); q.onsuccess = q.onerror = q.onblocked = r; }));
  await p.goto('http://localhost:8765/painel/?r=' + Date.now());
  await p.click('.tabbar [data-go="precos"]'); await p.$$eval('[data-bloco]', l => l.forEach(x => (x.open = true)));
  await p.waitForSelector('#modelList .mcard');
  assert.equal(await p.locator('#modelList .mcard').count(), 3);

  // combo novo
  await p.click('#newCombo');
  await p.fill('#comboForm [name=nome]', '2 Tradicional por R$90');
  await p.selectOption('#comboForm [name=alvo]', 'tradicional');
  await p.fill('#comboForm [name=qtd]', '2');
  await p.fill('#comboForm [name=preco]', '90');
  await p.check('#comboForm [name=ativo]');
  assert.match(await p.textContent('#comboFrase'), /em vez de/);
  await p.screenshot({ path: `${SHOTS}/p-combo.png` });
  await p.click('#comboForm [type=submit]');
  await p.waitForSelector('#comboSheet:not([open])', { state: 'attached' });
  assert.ok(await p.locator('.combo-row:has-text("2 Tradicional por R$90")').count());

  // modelo: preço, cor nova e um furo novo
  await p.click('#modelList .mcard[data-id="tradicional"]');
  await p.click('[data-etapa="2"]'); await p.fill('#modeloForm [name=preco]', '60'); await p.click('[data-etapa="3"]');
  await p.click('#addCor');
  const row = p.locator('.cor-row').last();
  await row.locator('[name=corNome]').fill('Amarelo');
  await row.locator('[name=corHex]').evaluate(i => { i.value = '#ffe066'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await p.click('[data-etapa="1"]');
  const antes = await p.locator('#furosBox .furo').count();
  const svgL = p.locator('#furosBox svg'); await svgL.scrollIntoViewIfNeeded();
  const box = await svgL.boundingBox();
  await svgL.click({ position: { x: box.width * .5, y: box.height * .12 } });
  assert.equal(await p.locator('#furosBox .furo').count(), antes + 1);
  await p.screenshot({ path: `${SHOTS}/p-modelo.png`, fullPage: false });
  await p.click('#modeloForm [type=submit]');
  await p.waitForSelector('#modeloSheet:not([open])', { state: 'attached' });
  await p.waitForTimeout(300);

  // nome de combo comprido não estoura a tela; apagar o modelo leva os combos dele
  await p.click('#newCombo');
  await p.fill('#comboForm [name=nome]', 'Promoção especialíssima de dia das mães combinando tudo');
  await p.selectOption('#comboForm [name=alvo]', 'plataforma');
  await p.fill('#comboForm [name=qtd]', '2'); await p.fill('#comboForm [name=preco]', '120');
  await p.click('#comboForm [type=submit]');
  await p.waitForSelector('#comboSheet:not([open])', { state: 'attached' });
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'painel sem rolagem lateral');
  assert.ok(await p.evaluate(() => [...document.querySelectorAll('.combo-row')].every(r => r.scrollWidth <= r.clientWidth + 1)), 'combo cabe no cartão');
  await p.click('#modelList .mcard[data-id="plataforma"]');
  await p.click('[data-etapa="3"]'); await p.click('#apagarModelo');
  await p.waitForSelector('#modeloSheet:not([open])', { state: 'attached' });
  assert.equal(await p.locator('.combo-row:has-text("especialíssima")').count(), 0, 'combo do modelo apagado saiu');
  assert.ok(await p.locator('.combo-row:has-text("2 Tradicional por R$90")').count(), 'outros combos ficam');

  // site reflete
  const s = await ctx.newPage(); s.on('pageerror', e => errs.push('site: ' + e.message));
  await s.goto('http://localhost:8765/?r=' + Date.now() + '#monte');
  await s.waitForSelector('#swatches .swatch');
  assert.ok(await s.locator('#swatches .swatch:has-text("Amarelo")').count(), 'cor nova no site');
  await s.click('#wizNext'); await s.click('#clear'); await s.waitForTimeout(900);
  assert.equal((await s.textContent('#total')).replace(/\s/g, ' '), 'R$ 60,00');
  await s.click('[data-go="3"]'); await s.click('#outroPar'); await s.click('[data-go="3"]'); await s.waitForTimeout(500);
  assert.match(await s.textContent('#combosAplicados'), /2 Tradicional por R\$90/);
  assert.deepEqual(errs, []);
  console.log('painel ok');
  await b.close();
})().catch(e => { console.error('FALHOU:', e.message); process.exit(1); });
