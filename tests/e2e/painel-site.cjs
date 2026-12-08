// e2e da aba Site e da compra com entrega, pagamento e esgotados. node tests/e2e/painel-site.cjs
const { chromium } = require(process.env.HOME + '/SuaVez/automacao/node_modules/playwright-core');
const assert = require('assert/strict');
const SHOTS = process.env.SHOTS || '/tmp', U = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto(U + 'painel/'); await p.waitForSelector('#iniPassos button');
  assert.equal(await p.locator('#iniPassos .ok').count(), 0); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const abre = t => p.click(`.cfg__box summary:text-is("${t}")`);
  const cabe = pg => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  // salvar sem mexer não muda nada
  await p.click('.tabbar [data-go="site"]'); await p.click('#siteForm [type=submit]'); await p.waitForSelector('#toast.is-on');
  // whatsapp
  await p.click('.tabbar [data-go="precos"]'); await p.$$eval('[data-bloco]', l => l.forEach(x => (x.open = true))); await p.fill('[name=whatsapp]', '(19) 98888-7777'); await p.click('#priceForm [type=submit]'); await p.waitForTimeout(400);
  // esgotados
  await p.click('#modelList .mcard[data-id="tradicional"]');
  await p.click('[data-etapa="2"]'); await p.click('#esgPick [data-n="37/38"]'); await p.click('[data-etapa="1"]'); await p.click('.cor-row >> nth=1 >> [data-cor-tem]');
  await p.screenshot({ path: `${SHOTS}/s-modelo.png` });
  await p.click('#modeloForm [type=submit]'); await p.waitForSelector('#modeloSheet:not([open])', { state: 'attached' }); await p.waitForTimeout(300);
  // preço na vitrine
  await p.click('.tabbar [data-go="posts"]'); await p.click('#postGrid .card >> nth=0'); await p.fill('[name=precoPost]', '90'); await p.click('#saveBtn');
  await p.waitForSelector('#sheet:not([open])', { state: 'attached' }); await p.waitForTimeout(400);
  // site
  await p.click('.tabbar [data-go="site"]');
  await p.click('#addBairro'); await p.fill('#bairroList [data-c=nome]', 'Jardim Amanda'); await p.fill('#bairroList [data-c=taxa]', '8');
  await p.click('#pagPick [data-p="Pix"]'); await p.click('#pagPick [data-p="Dinheiro"]');
  await p.fill('[name=gratisAcima]', '150');
  await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: `${SHOTS}/s-site.png` });
  await abre('Aviso no topo'); await p.check('[name=avisoLigado]'); await p.fill('[name=avisoTexto]', 'Aviso <b>teste</b>');
  await abre('Textos'); await p.fill('[data-texto=titulo1]', 'Crocs'); await p.fill('[data-texto=sub]', 'Só hoje, desde {preco}.');
  await abre('Fotos do site'); await p.setInputFiles('[data-foto=presente]', __dirname + '/../../img/b04.jpg'); await p.waitForSelector('[data-volta=presente]');
  await p.locator('#fotoList').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/s-fotos.png` });
  await abre('Partes que aparecem'); await p.uncheck('[name=sec-festas]');
  await abre('Temas da vitrine'); await p.fill('#temaList input >> nth=0', 'Heróis');
  await abre('Endereço, horário e Instagram'); await p.fill('[name=endereco]', 'Rua Nova, 10'); await p.fill('[name=horario]', 'Seg a sáb');
  assert.ok(await cabe(p), 'painel sem rolagem lateral');
  await p.click('#siteForm [type=submit]'); await p.waitForFunction(() => !document.querySelector('#siteForm').classList.contains('is-sujo'));

  // compra
  const s = await ctx.newPage(); s.on('pageerror', e => errs.push('site: ' + e.message));
  await s.goto(U + '#monte'); await s.waitForSelector('#swatches .swatch');
  assert.equal(await s.textContent('#aviso'), 'Aviso <b>teste</b>');
  assert.equal((await s.textContent('[data-t=titulo1]')).trim(), 'Crocs');
  assert.match(await s.textContent('[data-t=sub]'), /Só hoje, desde R\$ 55\./);
  assert.match(await s.getAttribute('[data-foto=presente]', 'src'), /^data:image/);
  assert.equal(await s.locator('#festas, a[href="#festas"]').count(), 0);
  assert.equal(await s.evaluate(() => document.querySelector('#precos').style.getPropertyValue('--next').trim()), 'var(--sky)');
  assert.match(await s.getAttribute('.visit__actions [data-link=mapa]', 'href'), /Rua%20Nova/);
  assert.match(await s.getAttribute('.phonebar', 'href'), /wa\.me\/5519988887777/);
  assert.ok(await s.locator('.fchip:has-text("Heróis")').count());
  assert.match(await s.textContent('.stk >> nth=0'), /R\$ 90/);
  assert.equal(await s.locator('#swatches .swatch:has-text("Rosa bebê")').count(), 0, 'cor esgotada some');
  await s.click('[data-go="1"]'); await s.click('#tray .pinbtn >> nth=0'); await s.waitForTimeout(300);
  await s.click('[data-go="2"]'); assert.ok(await s.isDisabled('.szc[data-v="37/38"]'));
  await s.click('[data-go="3"]');
  await s.click('#send'); await s.waitForTimeout(300);
  assert.equal(await s.getAttribute('[data-go="2"]', 'aria-current'), 'step', 'sem número volta pro tamanho');
  await s.click('.szc[data-v="39/40"]'); await s.click('[data-go="3"]');
  assert.equal(await s.locator('img.pedido__mini').count(), 1, 'miniatura com a foto da cor');
  await s.click('.opt:has([value=entrega])'); assert.match(await s.textContent('#recap'), /Escolha o bairro/);
  await s.selectOption('[name=zona]', 'Jardim Amanda'); await s.click('.opt:has([value=Pix])'); await s.fill('[name=nome]', 'Ana');
  assert.match(await s.textContent('#recap'), /8,00/);
  await s.waitForTimeout(700); assert.equal(await s.textContent('#total'), (await s.textContent('.recap__total b')), 'barra e resumo com o mesmo total');
  const msg = await s.evaluate(() => document.querySelector('#send')._msg);
  assert.match(msg, /Entrega em Jardim Amanda/); assert.match(msg, /com a entrega/); assert.match(msg, /Pagamento:\* Pix/);
  assert.match(await s.getAttribute('#send', 'href'), /5519988887777\?text=/);
  assert.ok(await cabe(s), 'site sem rolagem lateral');
  await s.locator('#pedido').scrollIntoViewIfNeeded(); await s.evaluate(() => scrollBy(0, 150)); await s.waitForTimeout(4200); await s.screenshot({ path: `${SHOTS}/s-pedido1.png` });
  await s.locator('#recap').scrollIntoViewIfNeeded(); await s.waitForTimeout(400); await s.screenshot({ path: `${SHOTS}/s-pedido2.png` });
  await s.reload(); await s.waitForSelector('#swatches .swatch'); await s.click('[data-go="3"]');
  assert.equal(await s.inputValue('[name=zona]'), 'Jardim Amanda'); assert.ok(await s.isChecked('[value=Pix]'));
  await s.locator('.stickers').scrollIntoViewIfNeeded(); await s.waitForTimeout(1800); await s.screenshot({ path: `${SHOTS}/s-vitrine.png` });
  // tudo desligado não quebra
  await p.uncheck('[name=sec-vitrine]'); await p.uncheck('[name=sec-presente]'); await p.uncheck('[name=retirar]'); await p.click('#siteForm [type=submit]');
  await p.waitForFunction(() => !document.querySelector('#siteForm').classList.contains('is-sujo'));
  await s.evaluate(() => localStorage.clear()); await s.goto(U + '?x=1'); await s.waitForSelector('#swatches .swatch'); await s.click('[data-go="3"]');
  assert.equal(await s.isVisible('#zonaFld'), true); await s.waitForTimeout(2500);
  assert.deepEqual(errs, []);
  console.log('site ok'); await b.close();
})().catch(e => { console.error('FALHOU:', e.stack.slice(0, 900)); process.exit(1); });
