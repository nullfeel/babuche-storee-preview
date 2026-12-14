// e2e do Início, pausa, cores, seleção de vários, duplicar e cópia. node tests/e2e/painel-inicio.cjs
const { chromium } = require(process.env.HOME + '/SuaVez/automacao/node_modules/playwright-core');
const assert = require('assert/strict');
const SHOTS = process.env.SHOTS || '/tmp', U = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  for (const [tag, vp] of [['m', { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }], ['d', { viewport: { width: 1440, height: 900 } }]]) {
    const ctx = await b.newContext({ ...vp, acceptDownloads: true }), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
    const cabe = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    await p.goto(U + 'painel/'); await p.waitForSelector('#iniPassos button'); await p.waitForTimeout(700);
    await p.screenshot({ path: `${SHOTS}/i-${tag}.png`, fullPage: true }); assert.ok(await cabe());
    // bolinha da chave liga/desliga no meio, dos dois lados
    const bola = () => p.evaluate(() => { const s = document.querySelector('#recebendo + span'), a = getComputedStyle(s, '::after'), n = parseFloat, b = a.boxSizing === 'border-box' ? 0 : 2 * n(a.borderTopWidth), x = new DOMMatrix(a.transform).e; return { cima: n(a.top), baixo: s.clientHeight - n(a.top) - n(a.height) - b, esq: n(a.left) + x, dir: s.clientWidth - n(a.left) - x - n(a.width) - b }; });
    const on = await bola(); assert.equal(on.cima, on.baixo, 'bolinha no meio'); assert.equal(on.dir, on.cima, 'ligada: mesma folga');
    await p.uncheck('#recebendo'); await p.waitForTimeout(500); const off = await bola(); assert.equal(off.cima, off.baixo); assert.equal(off.esq, off.cima, 'desligada: mesma folga'); await p.check('#recebendo'); await p.waitForTimeout(400);
    // aviso das fotos: diz quais faltam e leva direto pra subir
    assert.match(await p.textContent('#faltaFoto'), /Tradicional, Plataforma e Marca Costa/);
    await p.click('#faltaFoto button'); assert.equal(await p.locator('#modeloSheet[open]').count(), 1); assert.equal(await p.isVisible('#fotoExemplo'), true);
    await p.click('#modeloSheet [data-close]'); assert.equal(await p.locator('#modelList .selo-foto').count(), 3); await p.click('.tabbar [data-go="inicio"]');
    // passo leva ao campo certo
    await p.click('#iniPassos [data-passo="0"]'); assert.equal(await p.evaluate(() => document.activeElement.name), 'whatsapp');
    await p.fill('[name=whatsapp]', '19988887777'); await p.click('#priceForm [type=submit]'); await p.waitForTimeout(300);
    await p.goBack(); assert.equal(await p.isVisible('#iniPassos'), true, 'voltar do celular');
    assert.equal(await p.locator('#iniPassos .ok').count(), 1); assert.equal(await p.locator('.ini-boton').count(), 1);
    // vários botons de uma vez
    await p.click('.tabbar [data-go="pins"]'); await p.fill('#pinBusca', 'minnie'); assert.ok(await p.locator('#pinGrid .card').count() >= 2);
    const n = await p.locator('#pinGrid .card').count();
    await p.click('[data-selecionar=pins]'); await p.click('#loteTudo'); await p.waitForTimeout(200); await p.screenshot({ path: `${SHOTS}/l-${tag}.png` }); assert.ok(await cabe());
    await p.click('[data-lote=preco]'); await p.fill('#lotePreco', '7'); await p.click('#lotePrecoForm [type=submit]'); await p.waitForTimeout(400);
    assert.equal(await p.locator('#pinGrid .card:has-text("R$ 7")').count(), n);
    await p.click('[data-selecionar=pins]'); await p.click('#pinGrid .card >> nth=0'); await p.click('[data-lote=esconder]'); await p.waitForTimeout(400);
    assert.equal(await p.locator('#pinGrid .card.is-off').count(), 1); assert.equal(await p.isVisible('#lote'), false);
    // duplicar modelo
    await p.click('.tabbar [data-go="precos"]'); await p.$$eval('[data-bloco]', l => l.forEach(x => (x.open = true))); await p.click('#modelList .mcard >> nth=0'); await p.click('[data-etapa="2"]'); await p.click('#duplicarModelo'); await p.waitForTimeout(400);
    assert.match(await p.inputValue('#modeloForm [name=nome]'), /cópia/); await p.click('#modeloSheet [data-close]'); assert.equal(await p.locator('#modelList .mcard').count(), 4);
    // cores e saudação
    await p.click('.tabbar [data-go="inicio"]'); await p.click('[data-atalho=cores]'); await p.waitForTimeout(tag === 'd' ? 2500 : 300);
    await p.click('.paleta:has([value=natal])'); await p.click('summary:text-is("Mensagem do pedido")'); await p.fill('[name=saudacao]', 'Oi, loja!');
    await p.click('#siteForm [type=submit]'); await p.waitForFunction(() => !document.querySelector('#siteForm').classList.contains('is-sujo')); await p.waitForTimeout(tag === 'd' ? 3500 : 300);
    await p.screenshot({ path: `${SHOTS}/c-${tag}.png` }); assert.ok(await cabe());
    // cópia
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#exportar')]); const arq = `${SHOTS}/copia-${tag}.json`; await dl.saveAs(arq);
    await p.click('#resetDemo'); await p.waitForTimeout(400); await p.setInputFiles('#restaurar', arq); await p.waitForTimeout(500);
    // pausa
    await p.click('.tabbar [data-go="inicio"]'); await p.uncheck('#recebendo'); await p.fill('#pausaTexto', 'Voltamos dia 5'); await p.click('#pausaSalvar'); await p.waitForTimeout(400);
    const s = await ctx.newPage(); s.on('pageerror', e => errs.push('site ' + e.message));
    await s.goto(U + '#monte'); await s.waitForSelector('#swatches .swatch');
    assert.equal(await s.textContent('#aviso'), 'Voltamos dia 5');
    assert.equal(await s.evaluate(() => document.documentElement.style.getPropertyValue('--pink')), '#F0808A');
    await s.click('[data-go="3"]'); assert.match(await s.evaluate(() => document.querySelector('#send')._msg), /^Oi, loja!/);
    // só o par em branco: o botão fica desligado (aria-disabled), mas o toque ainda avisa da pausa
    const abas = ctx.pages().length; await s.click('#send', { force: true }); await s.waitForTimeout(400); assert.equal(ctx.pages().length, abas, 'pausado não abre o WhatsApp');
    assert.match(await s.textContent('#toast'), /Voltamos/);
    if (tag === 'd') { await s.evaluate(() => scrollTo(0, 0)); await s.waitForTimeout(2500); await s.screenshot({ path: `${SHOTS}/natal.png` }); }
    assert.deepEqual(errs, []); console.log('inicio', tag, 'ok'); await ctx.close();
  }
  await b.close();
})().catch(e => { console.error('FALHOU:', e.stack.slice(0, 900)); process.exit(1); });
