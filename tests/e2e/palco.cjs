// e2e do palco com foto: node tests/e2e/palco.cjs  (servidor em :8765)
const { chromium } = require(process.env.HOME + '/SuaVez/automacao/node_modules/playwright-core');
const assert = require('assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  for (const cor of ['Preto', 'Rosa']) {
    await p.goto(`http://localhost:8765/tests/palco.html?cor=${encodeURIComponent(cor)}`);
    const r = await p.waitForFunction(() => window.resultado).then(h => h.jsonValue());
    assert.match(r.filtro, /^url\(#tinta/);
    assert.equal(r.cor1, r.hex1, 'palco 1 na cor dele');
    assert.equal(r.cor2, r.hex2, 'palco 2 na cor dele');
    assert.equal(r.n, r.esperado);
    for (const f of r.furos) assert.ok(f.x >= r.box.x && f.x <= r.box.x + r.box.w && f.y >= r.box.y && f.y <= r.box.y + r.box.h, 'furo fora da foto');
    assert.ok(r.furos.every(f => f.r > 0 && (f.lado === 0 || f.lado === 1)));
    assert.ok(r.furos.some(f => f.lado === 0) && r.furos.some(f => f.lado === 1));
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${process.env.SHOTS || '/tmp'}/palco-${cor}.png` });
  }
  await p.goto('http://localhost:8765/tests/palco.html?semfuros=1');
  const r = await p.waitForFunction(() => window.resultado).then(h => h.jsonValue());
  assert.equal(r.n, 0);
  assert.deepEqual(errs, []);
  console.log('palco ok');
  await b.close();
})().catch(e => { console.error('FALHOU:', e.message); process.exit(1); });
