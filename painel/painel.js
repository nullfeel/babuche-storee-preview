import * as S from '../store.js';
import { autoMask, wandErase, circleMask, applyMask, bbox } from '../recorte-core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number(v) % 1 ? 2 : 0 });

let data = { precos: {}, pins: [], posts: [] };
let pinFilter = 'all';

/* ---------------- avisos ---------------- */
let tt;
function toast(t) { const n = $('#toast'); n.textContent = t; n.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => n.classList.remove('is-on'), 3200); }
function busy(t) { $('#busyText').textContent = t || 'Salvando…'; $('#busy').hidden = !t; }
const fail = (e, what) => { console.error(e); busy(); toast(`Não deu pra ${what}. Confira a internet e tente de novo.`); };

/* ---------------- entrar ---------------- */
async function boot() {
  const s = await S.auth.session().catch(() => null);
  if (s) return showApp();
  $('#login').hidden = false;
}
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.currentTarget, btn = $('button', f);
  $('#loginErr').textContent = ''; btn.disabled = true;
  try { await S.auth.signIn(f.email.value.trim(), f.senha.value); $('#login').hidden = true; showApp(); }
  catch (err) { $('#loginErr').textContent = err.message || 'Não deu pra entrar.'; }
  finally { btn.disabled = false; }
});
$('#logout').addEventListener('click', async () => { await S.auth.signOut(); location.reload(); });

async function showApp() {
  $('#app').hidden = false;
  $('#demoBar').hidden = S.live;
  $('#logout').hidden = !S.live;
  await load();
}
async function load() {
  busy('Carregando…');
  try { data = await S.listAll(); render(); fillPrices(); busy(); }
  catch (e) { fail(e, 'carregar o catálogo'); }
}
$('#resetDemo').addEventListener('click', async () => {
  if (!confirm('Apagar o que foi feito neste aparelho e voltar ao exemplo?')) return;
  await S.resetDemo(); await load(); toast('Pronto, voltou ao exemplo.');
});

/* ---------------- abas ---------------- */
$$('.tabbar [data-go]').forEach(b => b.addEventListener('click', () => {
  $$('.tabbar [data-go]').forEach(x => (x === b ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  $$('.view').forEach(v => (v.hidden = v.dataset.view !== b.dataset.go));
  scrollTo({ top: 0 });
}));

/* ---------------- listas ---------------- */
function render() { renderPins(); renderPosts(); }

function renderPins() {
  const counts = { all: data.pins.length };
  data.pins.forEach(p => (counts[p.tipo] = (counts[p.tipo] || 0) + 1));
  $('#pinFilter').innerHTML = [['all', 'Todos'], ...Object.entries(S.TIPOS).map(([k, t]) => [k, t.label])]
    .map(([k, l]) => `<button type="button" class="chip" data-f="${k}" aria-pressed="${pinFilter === k}">${l}<b>${counts[k] || 0}</b></button>`).join('');
  $$('#pinFilter .chip').forEach(c => c.addEventListener('click', () => { pinFilter = c.dataset.f; renderPins(); }));
  const list = data.pins.filter(p => pinFilter === 'all' || p.tipo === pinFilter);
  $('#pinsSub').textContent = `${data.pins.filter(p => p.ativo).length} no site. Aparecem no “Monte a sua”.`;
  $('#pinGrid').innerHTML = list.length ? list.map(p => `
    <li><button type="button" class="card ${p.ativo ? '' : 'is-off'}" data-id="${esc(p.id)}">
      <span class="card__img"><img src="${esc(S.fotoUrl(p.foto))}" alt="" loading="lazy"></span>
      <span class="card__name">${esc(p.nome)}</span>
      <span class="card__meta"><span class="tag tag--${p.tipo}">${esc(S.TIPOS[p.tipo]?.curto || p.tipo)}</span>${brl(S.precoDe(p, data.precos))}${p.preco != null ? ' *' : ''}</span>
    </button></li>`).join('')
    : `<li class="empty">Nenhum boton aqui ainda. Toque em “Novo boton”.</li>`;
  $$('#pinGrid .card').forEach(c => c.addEventListener('click', () => openEditor('pins', data.pins.find(p => String(p.id) === c.dataset.id))));
}

function renderPosts() {
  $('#postGrid').innerHTML = data.posts.length ? data.posts.map(p => `
    <li><button type="button" class="card ${p.ativo ? '' : 'is-off'}" data-id="${esc(p.id)}">
      <span class="card__img"><img src="${esc(S.fotoUrl(p.foto))}" alt="" loading="lazy"></span>
      <span class="card__name">${esc(p.titulo)}</span>
      <span class="card__meta">${(p.tags || []).map(t => `<span class="tag">${esc(S.TAGS[t] || t)}</span>`).join('')}</span>
    </button></li>`).join('')
    : `<li class="empty">Nenhuma foto ainda. Toque em “Nova foto”.</li>`;
  $$('#postGrid .card').forEach(c => c.addEventListener('click', () => openEditor('posts', data.posts.find(p => String(p.id) === c.dataset.id))));
}

/* ---------------- preços ---------------- */
const fmtTel = v => { const d = String(v || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''); return d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : d; };
function fillPrices() {
  const f = $('#priceForm');
  for (const k of ['babuche', 'emb', '3d', 'ouro', 'letra']) f.elements[k].value = data.precos[k] ?? '';
  f.elements.whatsapp.value = fmtTel(data.loja?.whatsapp);
}
$('#priceForm').elements.whatsapp.addEventListener('blur', e => (e.target.value = fmtTel(e.target.value)));
$('#priceForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.currentTarget, precos = {};
  for (const k of ['babuche', 'emb', '3d', 'ouro', 'letra']) precos[k] = Number(String(f.elements[k].value).replace(',', '.'));
  let tel = f.elements.whatsapp.value.replace(/\D/g, '');
  if (tel && !/^(55)?\d{10,11}$/.test(tel)) { toast('Confira o WhatsApp: DDD + número.'); f.elements.whatsapp.focus(); return; }
  if (tel && !tel.startsWith('55')) tel = '55' + tel;
  const loja = { ...(data.loja || {}), whatsapp: tel };
  busy('Salvando…');
  try { await S.saveAjustes(precos, loja); data.precos = precos; data.loja = loja; renderPins(); busy(); toast(S.live ? 'Salvo! Já vale no site.' : 'Salvo neste aparelho.'); }
  catch (err) { fail(err, 'salvar os preços'); }
});

/* ================= editor ================= */
const sheet = $('#sheet');
const ed = { kind: 'pins', item: null, steps: [], step: '', img: null, src: null, mask: null, undo: [], mode: 'auto', blob: null, url: '', tipo: 'emb', tags: [] };
const W = 640; // tamanho de trabalho do recorte

const TIP = {
  pins: `<svg viewBox="0 0 88 88" aria-hidden="true"><rect x="6" y="16" width="76" height="60" rx="8" fill="#fff" stroke="#3A1D2C" stroke-width="3" transform="rotate(-6 44 46)"/><circle cx="44" cy="45" r="17" fill="#FF8DBB" stroke="#3A1D2C" stroke-width="3"/><circle cx="38" cy="42" r="2.6" fill="#3A1D2C"/><circle cx="50" cy="42" r="2.6" fill="#3A1D2C"/><path d="M38 50c3 3 9 3 12 0" stroke="#3A1D2C" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M66 10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#FFE07A" stroke="#3A1D2C" stroke-width="2"/></svg>
    <div><b>Boton em cima de uma folha</b><p>Coloque numa folha lisa (branca é a melhor), bem perto da câmera e sem sombra forte. O fundo sai sozinho.</p></div>`,
  posts: `<svg viewBox="0 0 88 88" aria-hidden="true"><rect x="8" y="8" width="72" height="72" rx="14" fill="#fff" stroke="#3A1D2C" stroke-width="3"/><path d="M20 60c0-12 8-20 22-20h10c10 0 16 6 16 14v6z" fill="#FF8DBB" stroke="#3A1D2C" stroke-width="3" stroke-linejoin="round"/><circle cx="44" cy="50" r="3" fill="#3A1D2C"/><circle cx="54" cy="48" r="3" fill="#3A1D2C"/></svg>
    <div><b>Foto da babuche pronta</b><p>Fica quadrada no site. Pode usar a mesma foto do Instagram.</p></div>`,
};

function openEditor(kind, item = null) {
  Object.assign(ed, { kind, item, img: null, src: null, mask: null, undo: [], mode: 'auto', blob: null });
  if (ed.url) URL.revokeObjectURL(ed.url); ed.url = '';
  const isPin = kind === 'pins';
  ed.steps = item ? ['dados'] : isPin ? ['foto', 'crop', 'fundo', 'dados'] : ['foto', 'crop', 'dados'];
  $('#sheetTitle').textContent = item ? (isPin ? 'Editar boton' : 'Editar foto') : (isPin ? 'Novo boton' : 'Nova foto');
  $('#photoTip').innerHTML = TIP[kind];
  $$('[data-what]').forEach(n => (n.textContent = isPin ? 'boton' : 'babuche'));
  $('#crop').classList.remove('is-round');
  fillForm();
  if (!sheet.open) sheet.showModal();
  goStep(ed.steps[0]);
}
$('#newPin').addEventListener('click', () => openEditor('pins'));
$('#newPost').addEventListener('click', () => openEditor('posts'));

function goStep(name) {
  ed.step = name;
  $$('.step', sheet).forEach(s => (s.hidden = s.dataset.step !== name));
  const i = ed.steps.indexOf(name);
  $('#steps').innerHTML = ed.steps.length > 1 ? ed.steps.map((_, k) => `<li class="${k <= i ? 'on' : ''}"></li>`).join('') : '';
  $('#sheetBack').hidden = i <= 0;
  sheet.scrollTop = 0;
  if (name === 'crop') requestAnimationFrame(cropInit);
  if (name === 'dados') showPreview();
}
$('#sheetBack').addEventListener('click', () => { const i = ed.steps.indexOf(ed.step); if (i > 0) goStep(ed.steps[i - 1]); });
$('#sheetClose').addEventListener('click', () => sheet.close());
sheet.addEventListener('close', () => { if (ed.url) URL.revokeObjectURL(ed.url); ed.url = ''; ed.img = ed.base = null; ed.src = null; });
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });

/* ---------- passo 1: foto ---------- */
$$('[data-file]').forEach(inp => inp.addEventListener('change', async () => {
  const file = inp.files?.[0]; inp.value = '';
  if (!file) return;
  busy('Abrindo a foto…');
  try { ed.base = ed.img = await loadImage(file); ed.edge = ''; ed.rot = 0; quarter = 0; $('#rot').value = 0; busy(); goStep('crop'); }
  catch (e) { busy(); console.error(e); toast('Não consegui abrir essa foto. Tente outra.'); }
}));

async function loadImage(file) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch {
    bmp = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); });
  }
  // reduz fotos enormes pra não pesar no celular
  const max = 2200, w = bmp.width, h = bmp.height, k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return c;
}

/* ---------- passo 2: enquadrar ---------- */
const cv = $('#cropCanvas'), cx = cv.getContext('2d');
const cs = { V: 0, s: 1, min: 1, ox: 0, oy: 0, dpr: 1 };
function cropInit() {
  const r = cv.getBoundingClientRect();
  cs.dpr = Math.min(2, devicePixelRatio || 1);
  cs.V = cv.width = cv.height = Math.round(r.width * cs.dpr);
  const { width: iw, height: ih } = ed.img;
  cs.min = cs.s = cs.V / Math.min(iw, ih);
  cs.ox = (cs.V - iw * cs.s) / 2; cs.oy = (cs.V - ih * cs.s) / 2;
  $('#zoom').value = 1;
  drawCrop();
}
function clampCrop() {
  const { width: iw, height: ih } = ed.img;
  cs.ox = Math.min(0, Math.max(cs.V - iw * cs.s, cs.ox));
  cs.oy = Math.min(0, Math.max(cs.V - ih * cs.s, cs.oy));
}
function drawCrop() {
  clampCrop();
  cx.fillStyle = '#222'; cx.fillRect(0, 0, cs.V, cs.V);
  cx.imageSmoothingQuality = 'high';
  cx.drawImage(ed.img, cs.ox, cs.oy, ed.img.width * cs.s, ed.img.height * cs.s);
}
function zoomAt(px, py, f) {
  const ns = Math.min(cs.min * 5, Math.max(cs.min, cs.s * f));
  cs.ox = px - (px - cs.ox) * (ns / cs.s); cs.oy = py - (py - cs.oy) * (ns / cs.s); cs.s = ns;
  $('#zoom').value = (cs.s / cs.min).toFixed(2);
  drawCrop();
}
// cor média da borda da foto: preenche os cantos que aparecem ao girar, sem atrapalhar o "Tirar fundo"
function edgeColor(img) {
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data; let r = 0, gg = 0, b = 0, k = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (x < 3 || y < 3 || x >= n - 3 || y >= n - 3) { const i = (y * n + x) * 4; r += d[i]; gg += d[i + 1]; b += d[i + 2]; k++; }
  return `rgb(${r / k | 0},${gg / k | 0},${b / k | 0})`;
}
// girar: refaz a imagem girada mantendo o mesmo ponto no centro do quadrado
function setRot(deg) {
  if (!ed.base) return;
  const old = ed.img, fx = (cs.V / 2 - cs.ox) / (old.width * cs.s), fy = (cs.V / 2 - cs.oy) / (old.height * cs.s);
  ed.rot = ((deg + 540) % 360) - 180;
  const a = ed.rot * Math.PI / 180, { width: w, height: h } = ed.base;
  const c = document.createElement('canvas');
  c.width = Math.ceil(Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)));
  c.height = Math.ceil(Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)));
  const g = c.getContext('2d');
  g.fillStyle = ed.edge || (ed.edge = edgeColor(ed.base)); g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high';
  g.translate(c.width / 2, c.height / 2); g.rotate(a); g.drawImage(ed.base, -w / 2, -h / 2);
  ed.img = c;
  cs.min = cs.V / Math.min(c.width, c.height); cs.s = Math.max(cs.min, cs.s);
  cs.ox = cs.V / 2 - fx * c.width * cs.s; cs.oy = cs.V / 2 - fy * c.height * cs.s;
  $('#zoom').value = (cs.s / cs.min).toFixed(2);
  drawCrop();
}
// o controle fino vai de -45° a 45°; o 90° soma por fora
let quarter = 0;
$('#rot').addEventListener('input', e => setRot(quarter + Number(e.target.value)));
$('#rot90').addEventListener('click', () => { quarter = (quarter + 90) % 360; setRot(quarter + Number($('#rot').value)); });
$('#zoom').addEventListener('input', e => zoomAt(cs.V / 2, cs.V / 2, (cs.min * Number(e.target.value)) / cs.s));
{
  const box = $('#crop'), pts = new Map(); let last = null;
  const local = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cs.dpr, (e.clientY - r.top) * cs.dpr]; };
  const pinch = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; };
  box.addEventListener('pointerdown', e => { box.setPointerCapture(e.pointerId); pts.set(e.pointerId, local(e)); last = pts.size === 2 ? pinch() : null; });
  box.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !ed.img) return;
    const prev = pts.get(e.pointerId), now = local(e); pts.set(e.pointerId, now);
    if (pts.size === 1) { cs.ox += now[0] - prev[0]; cs.oy += now[1] - prev[1]; drawCrop(); }
    else if (pts.size === 2) { const p = pinch(); if (last) { cs.ox += p.m[0] - last.m[0]; cs.oy += p.m[1] - last.m[1]; zoomAt(p.m[0], p.m[1], p.d / last.d); } last = p; }
  });
  const up = e => { pts.delete(e.pointerId); last = pts.size === 2 ? pinch() : null; };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = local(e); zoomAt(x, y, e.deltaY < 0 ? 1.08 : 1 / 1.08); }, { passive: false });
}
function cropTo(size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  const side = cs.V / cs.s;
  g.drawImage(ed.img, -cs.ox / cs.s, -cs.oy / cs.s, side, side, 0, 0, size, size);
  return c;
}
const toBlob = (c, type, q) => new Promise(res => c.toBlob(res, type, q));
$('#cropOk').addEventListener('click', async () => {
  if (ed.kind === 'posts') {
    busy('Preparando…');
    ed.blob = await toBlob(cropTo(1080), 'image/jpeg', 0.86);
    busy(); goStep('dados');
    return;
  }
  const c = cropTo(W);
  ed.src = c.getContext('2d').getImageData(0, 0, W, W);
  setMode('auto');
  goStep('fundo');
});

/* ---------- passo 3: tirar o fundo ---------- */
const cut = $('#cutCanvas'); cut.width = cut.height = W;
const cutCtx = cut.getContext('2d');
let erasing = false;
function computeMask() {
  if (ed.mode === 'auto') ed.mask = autoMask(ed.src.data, W, W, Number($('#tol').value)).mask;
  else if (ed.mode === 'round') ed.mask = circleMask(W, W);
  else ed.mask = new Uint8Array(W * W).fill(1);
  ed.undo = []; $('#undoBtn').disabled = true;
  drawCut();
}
function drawCut() { cutCtx.putImageData(new ImageData(applyMask(ed.src.data, W, W, ed.mask), W, W), 0, 0); }
function setMode(m) {
  ed.mode = m;
  $$('#cutMode [data-mode]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.mode === m)));
  $('#autoTools').hidden = m !== 'auto';
  setErase(false);
  computeMask();
}
$$('#cutMode [data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
let tolT;
$('#tol').addEventListener('input', () => { clearTimeout(tolT); tolT = setTimeout(computeMask, 120); });
function setErase(on) {
  erasing = on;
  $('#eraseBtn').setAttribute('aria-pressed', String(on));
  $('#cutWrap').classList.toggle('is-erasing', on);
  $('#eraseBadge').hidden = !on;
}
$('#eraseBtn').addEventListener('click', () => setErase(!erasing));
cut.addEventListener('click', e => {
  if (!erasing || !ed.mask) return;
  const r = cut.getBoundingClientRect();
  const x = Math.floor(((e.clientX - r.left) / r.width) * W), y = Math.floor(((e.clientY - r.top) / r.height) * W);
  const before = ed.mask.slice();
  const n = wandErase(ed.src.data, W, W, ed.mask, x, y, 34);
  if (!n) { toast('Aí já está sem fundo.'); return; }
  ed.undo.push(before); if (ed.undo.length > 20) ed.undo.shift();
  $('#undoBtn').disabled = false;
  drawCut();
});
$('#undoBtn').addEventListener('click', () => { if (!ed.undo.length) return; ed.mask = ed.undo.pop(); $('#undoBtn').disabled = !ed.undo.length; drawCut(); });

$('#cutOk').addEventListener('click', async () => {
  const bb = bbox(ed.mask, W, W);
  if (!bb || bb.w * bb.h < 400) { toast('Sobrou pouca coisa. Diminua o “Fundo” ou use “Redondo”.'); return; }
  busy('Preparando…');
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = W;
  tmp.getContext('2d').putImageData(new ImageData(applyMask(ed.src.data, W, W, ed.mask), W, W), 0, 0);
  const OUT = 400, pad = 10, k = (OUT - 2 * pad) / Math.max(bb.w, bb.h);
  const out = document.createElement('canvas'); out.width = out.height = OUT;
  const g = out.getContext('2d'); g.imageSmoothingQuality = 'high';
  const dw = bb.w * k, dh = bb.h * k;
  g.drawImage(tmp, bb.x, bb.y, bb.w, bb.h, (OUT - dw) / 2, (OUT - dh) / 2, dw, dh);
  let b = await toBlob(out, 'image/webp', 0.9);
  if (!b || b.type !== 'image/webp') b = await toBlob(out, 'image/png');
  ed.blob = b;
  busy(); goStep('dados');
});

/* ---------- passo 4: dados ---------- */
const form = $('#dataForm');
function fillForm() {
  const it = ed.item || {}, isPin = ed.kind === 'pins';
  $$('[data-for]', form).forEach(n => {
    n.hidden = n.dataset.for !== ed.kind;
    $$('input', n).forEach(i => (i.disabled = n.hidden));
  });
  form.reset();
  form.ativo.checked = it.ativo ?? true;
  if (isPin) {
    form.nome.value = it.nome || '';
    ed.tipo = it.tipo || (pinFilter !== 'all' ? pinFilter : 'emb');
    renderTipo();
    form.precoProprio.checked = it.preco != null;
    form.preco.value = it.preco ?? '';
    $('#precoField').hidden = it.preco == null;
  } else {
    form.titulo.value = it.titulo || '';
    form.link.value = it.link || '';
    form.alt.value = it.alt || '';
    ed.tags = [...(it.tags || [])];
    renderTags();
  }
  $('#orderRow').hidden = !ed.item;
  $('#deleteBtn').hidden = !ed.item;
  $('#changePhoto').hidden = !ed.item;
  $('#saveBtn').textContent = ed.item ? 'Salvar mudanças' : (isPin ? 'Colocar no site' : 'Postar na vitrine');
}
function renderTipo() {
  $('#tipoSeg').innerHTML = Object.entries(S.TIPOS).map(([k, t]) =>
    `<button type="button" role="radio" aria-checked="${ed.tipo === k}" data-t="${k}">${k === 'ouro' ? 'Dourado' : t.label}<small>${brl(data.precos[k])}</small></button>`).join('');
  $$('#tipoSeg button').forEach(b => b.addEventListener('click', () => { ed.tipo = b.dataset.t; renderTipo(); }));
}
function renderTags() {
  $('#tagPick').innerHTML = Object.entries(S.TAGS).map(([k, l]) => `<button type="button" class="chip" data-t="${k}" aria-pressed="${ed.tags.includes(k)}">${l}</button>`).join('');
  $$('#tagPick .chip').forEach(c => c.addEventListener('click', () => {
    const t = c.dataset.t; ed.tags = ed.tags.includes(t) ? ed.tags.filter(x => x !== t) : [...ed.tags, t]; renderTags();
  }));
}
form.precoProprio.addEventListener('change', () => { $('#precoField').hidden = !form.precoProprio.checked; if (form.precoProprio.checked) form.preco.focus(); });
function showPreview() {
  if (ed.url) URL.revokeObjectURL(ed.url);
  ed.url = ed.blob ? URL.createObjectURL(ed.blob) : '';
  $('#previewImg').src = ed.url || S.fotoUrl(ed.item?.foto);
  $('#preview').classList.toggle('is-pin', ed.kind === 'pins');
}
$('#changePhoto').addEventListener('click', () => {
  ed.steps = ed.kind === 'pins' ? ['foto', 'crop', 'fundo', 'dados'] : ['foto', 'crop', 'dados'];
  goStep('foto');
});

form.addEventListener('submit', async e => {
  e.preventDefault();
  const isPin = ed.kind === 'pins', base = ed.item ? { ...ed.item } : {};
  if (!ed.item && !ed.blob) { toast('Falta a foto.'); goStep('foto'); return; }
  let it;
  if (isPin) {
    const preco = form.precoProprio.checked ? Number(String(form.preco.value).replace(',', '.')) : null;
    if (form.precoProprio.checked && !(preco >= 0)) { toast('Coloque o preço deste boton.'); form.preco.focus(); return; }
    it = { ...base, nome: form.nome.value.trim(), tipo: ed.tipo, preco, ativo: form.ativo.checked };
  } else {
    it = { ...base, titulo: form.titulo.value.trim(), tags: ed.tags, link: form.link.value.trim() || null, alt: form.alt.value.trim() || null, ativo: form.ativo.checked };
  }
  busy(ed.blob ? 'Enviando a foto…' : 'Salvando…');
  try {
    await S.saveItem(ed.kind, it, ed.blob);
    sheet.close();
    await load();
    toast(S.live ? (it.ativo ? 'Salvo! Já está no site.' : 'Salvo (escondido do site).') : 'Salvo neste aparelho.');
  } catch (err) { fail(err, 'salvar'); }
});

$('#deleteBtn').addEventListener('click', async () => {
  const nome = ed.item.nome || ed.item.titulo;
  if (!confirm(`Apagar “${nome}”? Não dá pra desfazer.`)) return;
  busy('Apagando…');
  try { await S.deleteItem(ed.kind, ed.item); sheet.close(); await load(); toast('Apagado.'); }
  catch (err) { fail(err, 'apagar'); }
});

$$('#orderRow [data-move]').forEach(b => b.addEventListener('click', async () => {
  const list = data[ed.kind], i = list.findIndex(x => x.id === ed.item.id), j = i + Number(b.dataset.move);
  if (j < 0 || j >= list.length) { toast(j < 0 ? 'Já é o primeiro.' : 'Já é o último.'); return; }
  [list[i], list[j]] = [list[j], list[i]];
  list.forEach((x, k) => (x.ordem = k));
  try { await S.reorder(ed.kind, list.map(x => x.id)); render(); toast(`Agora é o ${j + 1}º da lista.`); }
  catch (err) { fail(err, 'mudar a posição'); }
}));

boot();
