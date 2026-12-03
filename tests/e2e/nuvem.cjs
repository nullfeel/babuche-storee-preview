// e2e do modo nuvem com o Supabase imitado: leitura, banco fora do ar e entrada no painel. node tests/e2e/nuvem.cjs
const { chromium } = require(process.env.HOME + '/SuaVez/automacao/node_modules/playwright-core');
const assert = require('assert/strict');
const U = 'http://localhost:8765/', SB = 'https://teste.supabase.co', CH = 'sb_publishable_teste';
const cat = require('../../data/catalogo.json');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const errs = []; let fora = false, preco = 61; const pedidos = [];
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
  await ctx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `export const CONFIG = { supabaseUrl: '${SB}', supabaseKey: '${CH}' };` }));
  await ctx.route('**/cdn.jsdelivr.net/**', r => r.abort());
  await ctx.route(SB + '/**', async r => {
    const q = r.request(), u = new URL(q.url()); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    pedidos.push({ m: q.method(), p: u.pathname, h: q.headers(), b: q.postData() });
    if (fora) return r.fulfill({ status: 540, headers: cors, body: 'paused' });
    const json = (o, s = 200) => r.fulfill({ status: s, headers: cors, contentType: 'application/json', body: JSON.stringify(o) });
    if (u.pathname.includes('/auth/v1/token')) return q.postDataJSON().password === 'certa' ? json({ access_token: 'a.b.c', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r', user: { id: '1', email: 'dona@exemplo.com', aud: 'authenticated' } }) : json({ error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials' }, 400);
    if (q.method() !== 'GET') return r.fulfill({ status: 201, headers: cors });
    if (u.pathname.endsWith('/pins')) return json(cat.pins); if (u.pathname.endsWith('/posts')) return json(cat.posts);
    const linha = { precos: cat.precos, loja: {}, modelos: cat.modelos.map(m => ({ ...m, preco })), combos: cat.combos };
    return json((q.headers().accept || '').includes('pgrst.object') ? linha : [linha]);
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  const total = async () => { await p.goto(U + '?r=' + Date.now() + '#monte'); await p.waitForSelector('#swatches .swatch'); await p.waitForTimeout(900); return (await p.textContent('#total')).replace(/\s/g, ' '); };
  assert.equal(await total(), 'R$ 61,00');
  assert.ok(pedidos.every(x => x.h.apikey === CH && !x.h.authorization), 'chave nova vai só no apikey');
  fora = true; assert.equal(await total(), 'R$ 61,00', 'banco fora do ar: vale a última versão vista');
  fora = false; preco = 62; assert.equal(await total(), 'R$ 62,00', 'voltou: vale o banco');
  await p.goto(U + 'painel/'); await p.waitForSelector('#login:not([hidden])');
  await p.fill('[name=email]', 'dona@exemplo.com'); await p.fill('[name=senha]', 'errada'); await p.click('#loginForm button'); await p.waitForFunction(() => document.querySelector('#loginErr').textContent.includes('incorretos'));
  await p.fill('[name=senha]', 'certa'); await p.click('#loginForm button'); await p.waitForSelector('#iniPassos button'); assert.equal(await p.isVisible('#demoBar'), false);
  await p.click('.tabbar [data-go=precos]'); await p.click('[data-bloco=combos] summary'); await p.locator('#comboList .switch').first().click(); await p.waitForSelector('#toast.is-on');
  const g = pedidos.filter(x => x.m === 'POST' && x.p.endsWith('/ajustes')).at(-1); assert.deepEqual(Object.keys(JSON.parse(g.b)), ['id', 'combos']);
  assert.deepEqual(errs, []); console.log('nuvem ok'); await b.close();
})().catch(e => { console.error('FALHOU:', e.stack.slice(0, 700)); process.exit(1); });
