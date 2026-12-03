// e2e: modelo em etapas, zoom e cópia dos furos, primeiro acesso guiado. node tests/e2e/painel-guia.cjs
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
    assert.equal(await etapa(), '0'); assert.equal(await p.isVisible('#furosBox'), false); await shot('foto'); await cabe();
    await p.click('[data-etapa="3"]'); await p.click('#modeloForm [type=submit]'); await p.waitForTimeout(200);
    assert.equal(await etapa(), '0', 'sem foto volta pra foto');
    await p.setInputFiles('#modeloFoto', __dirname + '/../../img/modelos/base-3x4.webp');
    await p.waitForFunction(() => document.querySelector('#busy').hidden && !document.querySelector('#modeloPrevia').hidden);
    await p.click('#mProximo'); assert.equal(await etapa(), '1');
    // copiar furos
    assert.equal(await p.locator('#furosBox .furo').count(), 0);
    await p.selectOption('[data-copiar]', 'tradicional'); await p.waitForTimeout(200);
    assert.equal(await p.locator('#furosBox .furo').count(), 18, 'furos copiados');
    const pos = () => p.getAttribute('#furosBox .furo >> nth=0', 'transform');
    const a = await pos(); await p.click('[data-todos] summary'); await p.click('[data-mover="1,0"]'); assert.notEqual(await pos(), a, 'move todos'); await p.click('[data-mover="-1,0"]'); assert.equal(await pos(), a);
    // zoom: bolinhas se separam, arrastar o fundo passeia e não cria furo
    const larg = () => p.evaluate(() => document.querySelector('#furosBox svg').getBoundingClientRect().width);
    const w1 = await larg(); await shot('furos1'); await p.click('[data-zoom="1"]'); await p.click('[data-zoom="1"]'); await p.waitForTimeout(250);
    assert.ok(await larg() > w1 * 2.5, 'zoom 3x'); await shot('furos3'); await cabe();
    const cx = await p.locator('#furosBox .furos').boundingBox(), rol = () => p.evaluate(() => document.querySelector('#furosBox .furos').scrollLeft), r0 = await rol();
    await p.evaluate(() => { const w = document.querySelector('#furosBox .furos'); w.scrollTop = 0; });
    await p.mouse.move(cx.x + 60, cx.y + 14); await p.mouse.down(); await p.mouse.move(cx.x + 20, cx.y + 14, { steps: 5 }); await p.mouse.up();
    assert.ok(Math.abs(await rol() - r0 - 40) < 12, 'arrastar passeia'); assert.equal(await p.locator('#furosBox .furo').count(), 18);
    // tocar no meio de uma bolinha seleciona ela, mesmo com vizinhas
    await p.evaluate(() => { const w = document.querySelector('#furosBox .furos'), f = w.querySelectorAll('.furo circle')[13].getBoundingClientRect(), r = w.getBoundingClientRect(); w.scrollLeft += f.x - r.x - r.width / 2; w.scrollTop += f.y - r.y - r.height / 2; });
    const f = await p.locator('#furosBox .furo >> nth=13').locator('circle').last().boundingBox(); await p.mouse.click(f.x + f.width / 2, f.y + f.height / 2);
    assert.equal(await p.getAttribute('#furosBox .furo.is-sel', 'data-i'), '13');
    await p.click('[data-apagar]'); assert.equal(await p.locator('#furosBox .furo').count(), 17);
    await p.click('[data-desfazer]'); assert.equal(await p.locator('#furosBox .furo').count(), 18, 'desfazer');
    aceita = false; await p.selectOption('[data-copiar]', 'plataforma'); assert.equal(await p.inputValue('[data-copiar]'), ''); aceita = true;
    await p.click('#mProximo'); assert.equal(await etapa(), '2'); await shot('preco'); await cabe();
    await p.click('#mProximo'); await shot('cores'); await cabe();
    await p.click('#modeloForm [type=submit]'); await p.waitForTimeout(200); assert.equal(await etapa(), '2', 'sem nome volta pro nome');
    await p.fill('#modeloForm [name=nome]', 'Teste'); await p.click('#modeloForm [type=submit]'); await p.waitForSelector('#modeloSheet:not([open])', { state: 'attached' });
    assert.equal(await p.locator('#modelList .mcard:has-text("18 furos")').count(), 4);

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
