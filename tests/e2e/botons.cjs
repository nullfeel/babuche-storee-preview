// e2e da seção Botons (kits e avulsos): node tests/e2e/botons.cjs  (servidor em :8765, modo demonstração)
const { chromium } = require(process.env.HOME + '/SuaVez/automacao/node_modules/playwright-core');
const assert = require('assert/strict');
const SHOTS = process.env.SHOTS || '/tmp', U = 'http://localhost:8765/';

// catálogo de demonstração com dois "Unicórnio" a mais e sem kits (combos: os ids ligados)
async function prepara(p, combos = []) {
  await p.goto(U);
  await p.evaluate(async combos => {
    localStorage.clear();
    const cat = await (await fetch('/data/catalogo.json')).json();
    const base = cat.pins.find(x => x.tipo === '3d');
    cat.pins.push({ ...base, id: 'uni-1', nome: 'Unicórnio', ordem: 900 }, { ...base, id: 'uni-2', nome: 'Unicórnio arco-íris', ordem: 901 });
    cat.loja = { ...(cat.loja || {}), kitsBotons: [] };
    cat.combos.forEach(c => (c.ativo = combos.includes(c.id)));
    cat.loja.entrega = { retirar: true, entregar: true, bairros: [{ nome: 'Jardim Amanda', taxa: 8 }], gratisAcima: null };
    await new Promise((res, rej) => { const q = indexedDB.open('babuche-demo', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(cat, 'catalogo'); t.oncomplete = res; t.onerror = rej; }; });
  }, combos);
}
// kit salvo como o painel de demonstração salva (ajustes.loja.kitsBotons)
const semeiaKit = p => p.evaluate(async () => {
  const s = await import('/store.js');
  const d = await s.listAll();
  d.loja.kitsBotons = [{ id: 'kit-natal', nome: 'Kit Natal', foto: 'img/b04.jpg', qtd: 6, preco: 25, descricao: 'Hello Kitty, laço e coração', ativo: true, ordem: 0 }];
  await s.saveAjustes(d.precos, d.loja);
});
const abrir = async p => { await p.goto(U + '?r=' + Date.now()); await p.waitForSelector('#botons [data-bot]', { state: 'attached' }); await p.waitForTimeout(400); };
const msgDe = p => p.evaluate(() => document.querySelector('#send')._msg);
const txt = async (p, sel) => (await p.textContent(sel)).replace(/\s/g, ' ').trim();
const ver = async (p, sel) => { await p.locator(sel).scrollIntoViewIfNeeded(); await p.waitForTimeout(700); };
const cabe = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

// pedido só de botons: lista, total único, envio e mensagem; depois par + avulsos e combo
async function soBotons(p, tag) {
  await p.context().route('https://wa.me/**', r => r.abort());
  p.context().on('page', pg => pg.close().catch(() => {}));
  await prepara(p, ['c-emb3']); await semeiaKit(p); await abrir(p);

  // nada no pedido: envio desligado
  await p.click('.wiz__steps [data-go="3"]'); await p.waitForTimeout(500);
  assert.equal(await p.getAttribute('#send', 'aria-disabled'), 'true');
  assert.match(await txt(p, '#send'), /Escolha uma babuche ou botons/);
  assert.equal(await p.isVisible('#pedido'), false, 'sem "Par 1 · Falta o número" no pedido vazio');
  assert.equal(await p.isVisible('#recap'), false, 'sem resumo no pedido vazio');

  // 1 kit + 2 avulsos diferentes, sem tocar no montador
  await ver(p, '#botons');
  await p.locator('#botons [data-kit="kit-natal"] .botc__add').click();
  await p.click('#botons [data-aba=avulsos]');
  await p.locator('#botons [data-bot="hello-kitty"] [data-mais]').click();
  await p.click('#botons [data-bt="3d"]');
  const tres = p.locator('#botons [data-bot][data-tipo="3d"] >> nth=0'), id3 = await tres.getAttribute('data-bot');
  await tres.locator('[data-mais]').click();
  await p.click('#botons [data-bt=""]');
  await ver(p, '#visite');
  assert.match(await p.textContent('#barraPedido'), /3 itens/);
  const naBarra = await txt(p, '#barraTotal');
  assert.equal(naBarra, 'R$ 50,00', 'kit 25 + emborrachado 5 + 3D 20');

  // recarregar deixa o pedido guardado; Ver pedido retoma ele
  await abrir(p); await ver(p, '#visite');
  await p.click('#barraPedido'); await p.waitForTimeout(900);
  assert.equal(await p.getAttribute('.wiz__steps [data-go="3"]', 'aria-current'), 'step');
  assert.equal(await p.locator('#pedido .pedido__extra').count(), 3, '2 avulsos e 1 kit na lista');
  assert.doesNotMatch(await p.textContent('#pedido'), /Par 1/, 'par em branco não aparece');
  assert.match(await p.textContent('#pedido'), /1x Kit Natal/);
  assert.match(await txt(p, '#recap dt'), /^2 botons · 1 kit$/);
  assert.equal(await txt(p, '.recap__total b'), naBarra, 'resumo = barra do pedido');
  await p.waitForTimeout(600);
  assert.equal(await txt(p, '#total'), naBarra, 'barra do montador = resumo');
  assert.notEqual(await p.getAttribute('#send', 'aria-disabled'), 'true', 'só botons pode enviar');
  // entrega: a barra do pedido soma a taxa como o resumo e o montador
  await p.click('.opt:has([value=entrega])'); await p.selectOption('[name=zona]', 'Jardim Amanda'); await p.waitForTimeout(700);
  assert.equal(await txt(p, '.recap__total b'), 'R$ 58,00');
  assert.equal(await txt(p, '#total'), 'R$ 58,00');
  await ver(p, '#visite');
  assert.equal(await txt(p, '#barraTotal'), 'R$ 58,00', 'barra com a entrega');
  await p.click('.opt:has([value=retirar])'); await p.waitForTimeout(300);
  await p.locator('#pedido').scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${SHOTS}/bot-${tag}-pedido.png` });

  // − + da lista mexem no pedido
  const linha = p.locator('#pedido [data-extra="botons:hello-kitty"]');
  await linha.locator('[data-ex-mais]').click();
  assert.match(await linha.textContent(), /2x Hello Kitty/);
  assert.equal(await p.evaluate(() => document.activeElement?.hasAttribute('data-ex-mais')), true, 'foco fica no +');
  await linha.locator('[data-ex-menos]').click();
  assert.match(await linha.textContent(), /1x Hello Kitty/);

  // sem nome: avisa; com nome, envia
  await p.fill('#who [name=nome]', '');
  await p.click('#send'); await p.waitForTimeout(200);
  assert.match(await p.textContent('#toast'), /Escreva seu nome/);
  await p.fill('#who [name=nome]', 'Ana');
  await p.click('#send'); await p.waitForTimeout(300);
  assert.match(await p.textContent('#toast'), /WhatsApp|copiado/, 'pedido só de botons é enviado');
  let msg = await msgDe(p);
  assert.match(msg, /\*Botons avulsos:\* 1x Hello Kitty \(R\$ 5\), 1x .+ \(R\$ 20\)/);
  assert.match(msg, /\*Kits:\* 1x Kit Natal, 6 botons \(R\$ 25\)/);
  assert.doesNotMatch(msg, /\*Par 1:\*/); assert.doesNotMatch(msg, /Pode montar/);
  assert.equal(msg.match(/\*Total:\* (R\$\s[\d.,]+)/)[1].replace(/\s/g, ' '), await txt(p, '.recap__total b'), 'mensagem = resumo');

  // par com número + os botons: aparece o par e o "Pode montar"
  await p.click('.wiz__steps [data-go="2"]'); await p.click('.szc[data-v="37/38"]');
  await p.click('.wiz__steps [data-go="3"]'); await p.waitForTimeout(700);
  assert.equal(await p.locator('#pedido .pedido__par:not(.pedido__extra)').count(), 1);
  assert.match(await txt(p, '#recap dt'), /^1 par · 2 botons · 1 kit$/);
  assert.match(await txt(p, '#detail'), /^1 par · 2 botons avulsos · 1 kit/, 'barra do montador diz o que soma');
  msg = await msgDe(p);
  assert.match(msg, /\*Par 1:\*/); assert.match(msg, /\*Botons avulsos:\*/); assert.match(msg, /\*Kits:\*/); assert.match(msg, /Pode montar/);
  assert.equal(await txt(p, '#total'), await txt(p, '.recap__total b'));

  // 3 emborrachados avulsos ligam o combo
  await linha.locator('[data-ex-mais]').click(); await linha.locator('[data-ex-mais]').click();
  msg = await msgDe(p);
  assert.match(msg, /\*Combos:\*\n• 3 botons emborrachados/);
  assert.match(await p.textContent('#recap'), /Combos/);
  assert.equal(msg.match(/\*Total:\* (R\$\s[\d.,]+)/)[1].replace(/\s/g, ' '), await txt(p, '.recap__total b'));
  await p.waitForTimeout(700);
  assert.equal(await txt(p, '#total'), await txt(p, '.recap__total b'));

  // remover o kit e o par: sobra só o avulso, que ainda pode ir
  await p.locator('#pedido [data-extra="kits:kit-natal"] [data-ex-remover]').click();
  assert.equal(await p.locator('#pedido [data-extra^="kits:"]').count(), 0);
  await p.locator('#pedido [data-remover]').click();
  assert.equal(await p.locator('#pedido .pedido__extra').count(), 2);
  assert.notEqual(await p.getAttribute('#send', 'aria-disabled'), 'true');
  assert.ok(await cabe(p), 'sem rolagem lateral no pedido');
  await p.screenshot({ path: `${SHOTS}/bot-${tag}-pedido-fim.png` });
}

// pedido guardado só de botons + começar um par no montador: os botons não somem; link só de botons não é "par"
async function guardadoComBotons(p, tag) {
  await prepara(p); await abrir(p);
  await ver(p, '#botons');
  for (let k = 0; k < 3; k++) await p.locator('#botons [data-bot="hello-kitty"] [data-mais]').click();
  await abrir(p); await ver(p, '#visite');
  assert.match(await p.textContent('#barraPedido'), /3 itens/, 'guardado aparece na barra');
  await p.click('.wiz__steps [data-go="2"]'); await p.click('.szc[data-v="37/38"]');
  await p.click('.wiz__steps [data-go="3"]'); await p.fill('#who [name=nome]', 'Ana'); await p.waitForTimeout(700);
  assert.equal(await p.locator('#pedido .pedido__extra').count(), 1, 'os botons guardados continuam no pedido');
  assert.match(await txt(p, '#recap dt'), /^1 par · 3 botons$/);
  const msg = await msgDe(p);
  assert.match(msg, /\*Botons avulsos:\* 3x Hello Kitty/); assert.match(msg, /\*Par 1:\*/);
  assert.equal(await txt(p, '#total'), await txt(p, '.recap__total b'));
  await ver(p, '#visite');
  assert.match(await p.textContent('#barraPedido'), /4 itens/);

  const link = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  await p.goto(U + '?par=' + link({ v: 4, a: 0, i: [['tradicional', 'Rosa', '', []]], b: [['hello-kitty', 2]], k: [] }));
  await p.waitForSelector('#shared:not([hidden])');
  assert.equal(await txt(p, '#sharedTxt'), 'Pedido montado no site', 'link só de botons');
  await p.goto(U + '?par=' + link({ v: 4, a: 0, i: [['tradicional', 'Rosa', '35/36', []]], b: [], k: [] }));
  await p.waitForSelector('#shared:not([hidden])');
  assert.equal(await txt(p, '#sharedTxt'), 'Par montado no site');
}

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
    if (tag === 'm') assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('#botLista')).gridTemplateColumns.split(' ').length), 3, 'celular: 3 avulsos por linha');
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
    // destaque continua depois de buscar (a lista é refeita)
    await p.fill('#botBusca', await card().locator('.botc__nome').textContent()); await p.waitForTimeout(200);
    assert.ok(await card().evaluate(c => c.classList.contains('is-on')), 'cartão com quantidade continua destacado após a busca');
    await p.fill('#botBusca', ''); await p.waitForTimeout(200);
    assert.ok(await card().evaluate(c => c.classList.contains('is-on')), 'e ao limpar a busca');
    await p.locator('#visite').scrollIntoViewIfNeeded(); await p.waitForTimeout(700);
    assert.ok(await p.isVisible('#barraPedido'), 'barra aparece fora do montador');
    assert.match(await p.textContent('#barraPedido'), /3 itens/);
    assert.match((await p.textContent('#barraTotal')).replace(/\s/g, ' '), /R\$ 15,00/, 'par em branco não soma');
    await p.screenshot({ path: `${SHOTS}/bot-${tag}-barra.png` });
    await ver(p, '#monte');
    assert.equal(await p.isVisible('#barraPedido'), false, 'barra some com o montador na tela');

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
    await abrir(p);
    await ver(p, '#visite');
    assert.ok(await p.isVisible('#barraPedido'), 'pedido guardado só de botons também mostra a barra');
    assert.match(await p.textContent('#barraPedido'), /4 itens/);
    await p.locator('#botons').scrollIntoViewIfNeeded();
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
    await soBotons(p, tag);
    await guardadoComBotons(p, tag);
    assert.deepEqual(errs, []); console.log('botons', tag, 'ok'); await ctx.close();
  }
  await b.close();
})().catch(e => { console.error('FALHOU:', e.stack.slice(0, 900)); process.exit(1); });
