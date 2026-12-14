// e2e da seção Botons (kits e avulsos): node tests/e2e/botons.cjs  (servidor em :8765, modo demonstração)
const { chromium } = require(process.env.HOME + '/SuaVez/automacao/node_modules/playwright-core');
const assert = require('assert/strict');
const SHOTS = process.env.SHOTS || '/tmp', U = 'http://localhost:8765/';

// catálogo de demonstração com dois "Unicórnio" a mais e sem kits
async function prepara(p) {
  await p.goto(U);
  await p.evaluate(async () => {
    localStorage.clear();
    const cat = await (await fetch('/data/catalogo.json')).json();
    const base = cat.pins.find(x => x.tipo === '3d');
    cat.pins.push({ ...base, id: 'uni-1', nome: 'Unicórnio', ordem: 900 }, { ...base, id: 'uni-2', nome: 'Unicórnio arco-íris', ordem: 901 });
    cat.loja = { ...(cat.loja || {}), kitsBotons: [] };
    await new Promise((res, rej) => { const q = indexedDB.open('babuche-demo', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(cat, 'catalogo'); t.oncomplete = res; t.onerror = rej; }; });
  });
}
// kit salvo como o painel de demonstração salva (ajustes.loja.kitsBotons)
const semeiaKit = p => p.evaluate(async () => {
  const s = await import('/store.js');
  const d = await s.listAll();
  d.loja.kitsBotons = [{ id: 'kit-natal', nome: 'Kit Natal', foto: 'img/b04.jpg', qtd: 6, preco: 25, descricao: 'Hello Kitty, laço e coração', ativo: true, ordem: 0 }];
  await s.saveAjustes(d.precos, d.loja);
});
const abrir = async p => { await p.goto(U + '?r=' + Date.now()); await p.waitForSelector('#botons [data-bot]', { state: 'attached' }); await p.waitForTimeout(400); };
const cabe = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  for (const [tag, vp] of [['m', { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }], ['d', { viewport: { width: 1440, height: 900 } }]]) {
    const ctx = await b.newContext(vp), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await prepara(p); await abrir(p);

    // seção depois do catálogo; sem kit não há aba Kits
    assert.ok(await p.evaluate(() => document.querySelector('#catalogo').compareDocumentPosition(document.querySelector('#botons')) & Node.DOCUMENT_POSITION_FOLLOWING), '#botons depois de #catalogo');
    await p.locator('#botons').scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
    assert.ok(await p.isVisible('#botons'));
    assert.equal(await p.locator('#botons [data-aba=kits]').count(), 0, 'sem kit, sem aba Kits');
    const cartoes = p.locator('#botons [data-bot]:visible');
    assert.equal(await cartoes.count(), 12, '12 de cada vez');
    assert.ok(await p.isVisible('#botMais'));
    assert.match(await p.textContent('#botMais'), /Ver mais \(\d+\)/);
    await p.screenshot({ path: `${SHOTS}/bot-${tag}-avulsos.png` });
    assert.ok(await cabe(p), 'sem rolagem lateral');

    // busca sem acento
    await p.fill('#botBusca', 'unicornio'); await p.waitForTimeout(200);
    const nomes = await p.$$eval('#botons [data-bot] .botc__nome', l => l.filter(x => x.offsetParent).map(x => x.textContent));
    assert.ok(nomes.length >= 2 && nomes.every(n => n.includes('Unicórnio')), nomes.join());
    await p.fill('#botBusca', ''); await p.waitForTimeout(200);

    // + 3× num emborrachado
    const emb = p.locator('#botons [data-bot][data-tipo=emb] >> nth=0'), id = await emb.getAttribute('data-bot');
    const card = () => p.locator(`#botons [data-bot="${id}"]`);
    for (let k = 0; k < 3; k++) await card().locator('[data-mais]').click();
    assert.equal((await card().locator('.qtd').textContent()).trim(), '3');
    await p.locator('#visite').scrollIntoViewIfNeeded(); await p.waitForTimeout(700);
    assert.ok(await p.isVisible('#barraPedido'), 'barra aparece fora do montador');
    assert.match(await p.textContent('#barraPedido'), /3 itens/);
    assert.match((await p.textContent('#barraTotal')).replace(/\s/g, ' '), /R\$ 15,00/, 'par em branco não soma');
    await p.screenshot({ path: `${SHOTS}/bot-${tag}-barra.png` });

    // com kit: aba Kits primeiro; Adicionar vira − 1 +
    await semeiaKit(p); await abrir(p);
    await p.locator('#botons').scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
    assert.equal(await p.getAttribute('#botons [data-aba=kits]', 'aria-selected'), 'true', 'aba Kits abre primeiro');
    const kit = p.locator('#botons [data-kit="kit-natal"]');
    assert.match(await kit.textContent(), /6 botons/);
    await p.screenshot({ path: `${SHOTS}/bot-${tag}-kits.png` });
    await kit.getByRole('button', { name: /Adicionar/ }).click();
    assert.equal((await kit.locator('.qtd').textContent()).trim(), '1');
    assert.equal(await kit.locator('[data-menos]').count(), 1); assert.equal(await kit.locator('[data-mais]').count(), 1);
    assert.ok(await cabe(p), 'sem rolagem lateral com kit');

    // recarregar: o pedido guardado é retomado antes do +
    await abrir(p); await p.locator('#botons').scrollIntoViewIfNeeded();
    await p.click('#botons [data-aba=avulsos]');
    await card().locator('[data-mais]').click();
    assert.equal((await card().locator('.qtd').textContent()).trim(), '4', 'nada se perdeu');
    await p.click('#botons [data-aba=kits]');
    assert.equal((await kit.locator('.qtd').textContent()).trim(), '1', 'o kit continua');
    await p.locator('#visite').scrollIntoViewIfNeeded(); await p.waitForTimeout(700);
    assert.match(await p.textContent('#barraPedido'), /5 itens/);
    await p.click('#barraPedido'); await p.waitForTimeout(900);
    assert.equal(await p.getAttribute('.wiz__steps [data-go="3"]', 'aria-current'), 'step', 'Ver pedido abre o resumo');

    assert.ok(await cabe(p), 'sem rolagem lateral no fim');
    assert.deepEqual(errs, []); console.log('botons', tag, 'ok'); await ctx.close();
  }
  await b.close();
})().catch(e => { console.error('FALHOU:', e.stack.slice(0, 900)); process.exit(1); });
