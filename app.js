import { loadCatalog, fotoUrl, precoDe, TIPOS } from './store.js';

(async () => {
  const CAT = await loadCatalog();
  const PRECOS = CAT.precos;
  const BASE = PRECOS.babuche ?? 55;
  const INK = '#3A1D2C';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = typeof window.gsap !== 'undefined' && !reduce ? window.gsap : null;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const brlS = v => 'R$ ' + (Number(v) % 1 ? Number(v).toFixed(2).replace('.', ',') : Number(v || 0));
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const unwait = () => document.documentElement.classList.remove('wait');
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const mix = (hex, target, amt) => {
    const a = hex.match(/\w\w/g).map(h => parseInt(h, 16));
    const b = target.match(/\w\w/g).map(h => parseInt(h, 16));
    return '#' + a.map((v, k) => Math.round(v + (b[k] - v) * amt).toString(16).padStart(2, '0')).join('');
  };

  /* ================= Dados ================= */
  const COLORS = [
    { name: 'Rosa', hex: '#FF9EC6' },
    { name: 'Rosa bebê', hex: '#FFD6CF' },
    { name: 'Branco', hex: '#FBF8F4' },
    { name: 'Cinza', hex: '#A3A7AF' },
    { name: 'Preto', hex: '#45434D' },
    { name: 'Verde', hex: '#33C172' },
    { name: 'Azul bebê', hex: '#A8D8FF' },
    { name: 'Lilás', hex: '#D2B8F5' },
  ];
  // botons reais, vindos do painel da loja
  const PINS = {};
  for (const t in TIPOS) PINS[t] = [];
  CAT.pins.forEach(p => PINS[p.tipo]?.push(p));
  const INFO = {};
  CAT.pins.forEach(p => (INFO[p.id] = { ...p, url: fotoUrl(p.foto), price: precoDe(p, PRECOS) }));
  const TABS = Object.keys(PINS).filter(t => PINS[t].length);
  const pick = (t, k = 0) => PINS[t]?.[k]?.id ?? PINS[t]?.[0]?.id;
  const pinImage = (id, size, parent) => el('image', { href: INFO[id].url, x: -size / 2, y: -size / 2, width: size, height: size, filter: 'url(#sticker)', preserveAspectRatio: 'xMidYMid meet' }, parent);
  const ALL_PINS = Object.keys(INFO);

  const state = { color: COLORS[0], placed: new Map() };

  /* ================= Babu, a mascote ================= */
  const babu = $('#babu');
  const BABU_HOLES = [[248, 101], [282, 95], [316, 101], [346, 116], [228, 130], [261, 126], [294, 128], [327, 136], [358, 150], [244, 157], [276, 157], [308, 160]];
  const babuHoles = $('#babuHoles');
  const babuPins = $('#babuPins');
  const babuFill = new Map();
  BABU_HOLES.forEach(([x, y]) => el('ellipse', { cx: x, cy: y, rx: 10.5, ry: 7.5, stroke: INK, 'stroke-width': 3, class: 'bh' }, babuHoles));

  function paintBabu() {
    const c = state.color.hex;
    const set = (sel, prop, v) => $$(sel, babu).forEach(n => n.style[prop] = v);
    set('.babu__upper', 'fill', c);
    set('.babu__sole', 'fill', mix(c, INK, .14));
    set('.babu__strap', 'stroke', mix(c, '#ffffff', .2));
    set('.babu__rivet', 'fill', mix(c, '#ffffff', .4));
    set('.babu__in', 'fill', mix(c, INK, .55));
    set('.bh', 'fill', mix(c, INK, .5));
  }

  const LINES = ['Mais um!', 'Que chique!', 'Tô um luxo!', 'Amei esse!', 'Põe mais!', 'Tô brilhando!', 'Que fofo!'];
  const bubble = $('.bubble');
  function say(t) {
    if (!bubble) return;
    bubble.textContent = t;
    if (G) G.fromTo(bubble, { scale: .6, rotation: -8 }, { scale: 1, rotation: 0, duration: .5, ease: 'back.out(3)' });
  }

  function babuPin(i, id, from) {
    if (!INFO[id]) return;
    const [x, y] = BABU_HOLES[i];
    const g = el('g', { transform: `translate(${x} ${y})` }, babuPins);
    const inner = el('g', {}, g);
    pinImage(id, 38, inner);
    babuFill.set(i, g);
    if (G) {
      if (from === 'rain') G.fromTo(inner, { y: -420, rotation: -120 }, { y: 0, rotation: 0, duration: .9, ease: 'bounce.out', delay: Math.random() * .2 });
      else G.fromTo(inner, { scale: 0, rotation: -60, transformOrigin: '50% 50%' }, { scale: 1, rotation: 0, duration: .55, ease: 'back.out(3)' });
    }
  }
  function squash() {
    if (!G) return;
    G.timeline()
      .to('.babu__body', { scaleY: .9, scaleX: 1.06, duration: .1, ease: 'power2.out' })
      .to('.babu__body', { scaleY: 1, scaleX: 1, duration: .6, ease: 'elastic.out(1.1, .35)' });
  }
  function babuClick() {
    const free = BABU_HOLES.map((_, i) => i).filter(i => !babuFill.has(i));
    if (!free.length) {
      say('Ufa! De novo?');
      const nodes = [...babuFill.values()];
      babuFill.clear();
      if (G) G.to(nodes.map(n => n.firstChild), { y: 'random(-160,-60)', x: 'random(-80,80)', rotation: 'random(-200,200)', opacity: 0, duration: .6, ease: 'power2.out', stagger: .02, onComplete: () => nodes.forEach(n => n.remove()) });
      else nodes.forEach(n => n.remove());
      squash();
      return;
    }
    const i = free[Math.floor(Math.random() * free.length)];
    babuPin(i, ALL_PINS[Math.floor(Math.random() * ALL_PINS.length)]);
    squash();
    say(LINES[Math.floor(Math.random() * LINES.length)]);
  }
  babu?.addEventListener('click', babuClick);

  /* ================= Montador (vista de cima) ================= */
  const OUTLINE = 'M100 10C150 10 186 48 189 108C193 188 176 248 171 300C166 360 151 410 100 412C49 410 34 360 29 300C24 248 7 188 11 108C14 48 50 10 100 10Z';
  const OPENING = 'M100 214C140 214 153 258 151 310C149 368 131 398 100 398C69 398 51 368 49 310C47 258 60 214 100 214Z';
  const FOOTBED = 'M100 228C131 228 141 263 140 308C139 358 125 384 100 384C75 384 61 358 60 308C59 263 69 228 100 228Z';
  const HOLES = [];
  // furos espaçados no tamanho de um boton: cada boton cabe no seu furo sem cobrir o vizinho
  [[56, [80, 120]], [92, [60, 100, 140]], [128, [40, 80, 120, 160]], [164, [60, 100, 140]], [200, [36, 164]]]
    .forEach(([y, xs]) => xs.forEach(x => HOLES.push([x, y])));
  const SHOES = [
    { toPair: ([x, y]) => [220 - x, 12 + y], transform: 'translate(220 12) scale(-1 1)' },
    { toPair: ([x, y]) => [240 + x, 12 + y], transform: 'translate(240 12)' },
  ];
  // o mais comum é 3 em cada pé: os 3 primeiros formam um triângulo no meio do bico, depois vai abrindo
  const FIRST3 = [3, 6, 7];
  const ORDER = FIRST3.concat(HOLES.map((p, i) => ({ i, d: Math.hypot(p[0] - 100, (p[1] - 120) * 1.15) })).filter(o => !FIRST3.includes(o.i)).sort((a, b) => a.d - b.d).map(o => o.i));
  const AUTO = [];
  ORDER.forEach(i => { AUTO.push([0, i]); AUTO.push([1, i]); });

  const svg = $('#pair');
  const shoesG = $('#shoes');
  const pinsG = el('g', { id: 'pins' }, svg);
  const parts = [];

  SHOES.forEach((s, si) => {
    const g = el('g', { class: 'shoe', transform: s.transform }, shoesG);
    el('path', { d: OUTLINE, fill: INK, opacity: .14, transform: 'translate(0 9)' }, g);
    const body = el('path', { d: OUTLINE, stroke: INK, 'stroke-width': 5, 'stroke-linejoin': 'round' }, g);
    el('path', { d: OUTLINE, fill: 'none', stroke: '#fff', 'stroke-opacity': .5, 'stroke-width': 4, transform: 'translate(100 210) scale(.92) translate(-100 -210)' }, g);
    el('path', { d: 'M58 40C80 22 120 22 142 40', fill: 'none', stroke: '#fff', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: .75 }, g);
    const opening = el('path', { d: OPENING, stroke: INK, 'stroke-width': 4 }, g);
    const bed = el('path', { d: FOOTBED }, g);
    const nubs = el('g', {}, g);
    for (let y = 252; y < 372; y += 18) for (let x = 76; x <= 124; x += 16) el('circle', { cx: x, cy: y, r: 2.4, fill: INK, opacity: .14 }, nubs);
    el('path', { d: 'M24 318C52 374 148 374 176 318', fill: 'none', stroke: INK, 'stroke-width': 24, 'stroke-linecap': 'round' }, g);
    const strap = el('path', { d: 'M24 318C52 374 148 374 176 318', fill: 'none', 'stroke-width': 15, 'stroke-linecap': 'round' }, g);
    const rivets = [el('circle', { cx: 24, cy: 316, r: 11, stroke: INK, 'stroke-width': 4 }, g), el('circle', { cx: 176, cy: 316, r: 11, stroke: INK, 'stroke-width': 4 }, g)];
    const holes = HOLES.map(([x, y], i) => el('circle', { cx: x, cy: y, r: 9, stroke: INK, 'stroke-width': 2.8, class: 'hole', 'data-s': si, 'data-i': i }, g));
    parts.push({ body, opening, bed, strap, rivets, holes });
  });

  function paintPair() {
    const c = state.color.hex;
    const deep = mix(c, INK, .55);
    parts.forEach(p => {
      p.body.style.fill = c;
      p.opening.style.fill = deep;
      p.bed.style.fill = mix(c, INK, .2);
      p.strap.style.stroke = mix(c, '#ffffff', .18);
      p.rivets.forEach(r => (r.style.fill = mix(c, '#ffffff', .4)));
      p.holes.forEach(h => (h.style.fill = deep));
    });
    $('#stageBadge').textContent = state.color.name;
  }

  /* cores */
  const sw = $('#swatches');
  COLORS.forEach((c, k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'swatch';
    b.innerHTML = `<i style="background:${c.hex}"></i><span>${c.name}</span>`;
    b.setAttribute('aria-pressed', String(k === 0));
    b.addEventListener('click', () => {
      state.color = c;
      $$('.swatch', sw).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      paintPair(); paintBabu(); update();
      if (G) G.fromTo('.shoe', { y: 0 }, { y: -18, duration: .16, yoyo: true, repeat: 1, ease: 'power2.out', stagger: .06 });
    });
    sw.appendChild(b);
  });

  /* bandeja */
  const tray = $('#tray');
  const tabsEl = $('#tabs');
  tabsEl.style.gridTemplateColumns = `repeat(${TABS.length + 1}, minmax(0, 1fr))`;
  tabsEl.innerHTML = TABS.map((t, k) => `<button type="button" role="tab" aria-selected="${k === 0}" data-tab="${t}">${t === 'ouro' ? 'Dourado' : t === 'emb' ? 'Borracha' : TIPOS[t].label}<b>${brlS(PRECOS[t])}</b></button>`).join('')
    + `<button type="button" role="tab" aria-selected="false" data-tab="letras">Letras<b>${brlS(PRECOS.letra ?? 5)}</b></button>`;
  function renderTray(tab) {
    tray.innerHTML = '';
    tray.scrollTop = 0;
    (PINS[tab] || []).forEach(p => {
      const info = INFO[p.id];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pinbtn'; b.dataset.pin = p.id;
      b.setAttribute('aria-label', `Colocar ${info.nome}, ${TIPOS[p.tipo].curto}, ${brl(info.price)}`);
      b.innerHTML = `<img src="${esc(info.url)}" alt="" draggable="false" loading="lazy"><span>${esc(info.nome)}</span>${p.preco != null ? `<em>${brlS(info.price)}</em>` : ''}`;
      bindDrag(b, { kind: 'pin', id: p.id });
      tray.appendChild(b);
    });
  }
  $$('.tabs [role=tab]').forEach(t => t.addEventListener('click', () => {
    $$('.tabs [role=tab]').forEach(x => x.setAttribute('aria-selected', String(x === t)));
    const letras = t.dataset.tab === 'letras';
    tray.hidden = letras; $('#letters').hidden = !letras;
    if (letras) setTimeout(() => $('#letterInput').focus(), 50); else renderTray(t.dataset.tab);
  }));

  /* colocar e tirar */
  const holePair = (s, i) => SHOES[s].toPair(HOLES[i]);
  function drawPlaced(key, item, animate = true) {
    const [s, i] = key.split('-').map(Number);
    const [x, y] = holePair(s, i);
    $(`[data-key="${key}"]`, pinsG)?.remove();
    const g = el('g', { class: 'placed', 'data-key': key, transform: `translate(${x} ${y})`, role: 'button', tabindex: 0 }, pinsG);
    const inner = el('g', {}, g);
    if (item.kind === 'letter') el('use', { href: '#pin-letra', x: -17, y: -17, width: 34, height: 34 }, inner);
    else pinImage(item.id, 40, inner);
    if (item.kind === 'letter') {
      const t = el('text', { x: 0, y: 6.2, 'text-anchor': 'middle', 'font-family': 'Lilita One, sans-serif', 'font-size': 18, fill: INK }, inner);
      t.textContent = item.char;
    }
    g.setAttribute('aria-label', `Tirar ${item.kind === 'letter' ? 'letra ' + item.char : INFO[item.id].nome}`);
    const rm = () => removeAt(key);
    g.addEventListener('click', rm);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); rm(); } });
    if (G && animate) G.fromTo(inner, { y: -60, scale: .4, rotation: -50 }, { y: 0, scale: 1, rotation: 0, duration: .6, ease: 'back.out(2.4)' });
  }
  function placeAt(key, item) { state.placed.set(key, item); drawPlaced(key, item); update(); }
  function removeAt(key) {
    const g = $(`[data-key="${key}"]`, pinsG);
    state.placed.delete(key); update();
    if (!g) return;
    if (G) G.to(g.firstChild, { y: -40, rotation: 90, scale: 0, duration: .35, ease: 'power2.in', onComplete: () => g.remove() });
    else g.remove();
  }
  function autoPlace(item) {
    for (const [s, i] of AUTO) { const k = `${s}-${i}`; if (!state.placed.has(k)) return placeAt(k, item); }
    toast(`Cabem ${HOLES.length} botons em cada pé e as duas estão cheias! Toque num boton pra tirar.`);
  }

  /* arrastar (mouse e dedo) */
  const ghost = $('#ghost');
  let target = null;
  function nearest(cx, cy) {
    const m = svg.getScreenCTM(); if (!m) return null;
    const pt = svg.createSVGPoint(); let best = null, bd = 1e9;
    SHOES.forEach((_, si) => HOLES.forEach((__, i) => {
      [pt.x, pt.y] = holePair(si, i);
      const p = pt.matrixTransform(m); const d = Math.hypot(p.x - cx, p.y - cy);
      if (d < bd) { bd = d; best = `${si}-${i}`; }
    }));
    return bd <= Math.max(24, 22 * m.a) ? best : null;
  }
  function setTarget(k) {
    if (target === k) return;
    if (target) { const [s, i] = target.split('-'); parts[s].holes[i].classList.remove('is-target'); }
    target = k;
    if (k) { const [s, i] = k.split('-'); parts[s].holes[i].classList.add('is-target'); }
  }
  function bindDrag(btn, item) {
    let start = null, dragging = false;
    btn.addEventListener('pointerdown', e => { if (e.button === 0) start = { x: e.clientX, y: e.clientY, id: e.pointerId, type: e.pointerType }; dragging = false; });
    btn.addEventListener('pointermove', e => {
      if (!start || e.pointerId !== start.id || start.type === 'touch') return; // no celular, toque coloca
      if (!dragging && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) {
        dragging = true; btn.setPointerCapture(e.pointerId);
        ghost.innerHTML = btn.querySelector('img').outerHTML; ghost.style.display = 'block';
      }
      if (dragging) { ghost.style.transform = `translate(${e.clientX - 32}px, ${e.clientY - 32}px) rotate(-10deg)`; setTarget(nearest(e.clientX, e.clientY)); }
    });
    const end = e => {
      if (!start) return;
      if (dragging) { ghost.style.display = 'none'; if (target) placeAt(target, { ...item }); setTarget(null); }
      else if (e.type === 'pointerup') autoPlace({ ...item });
      start = null; dragging = false;
    };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', () => { ghost.style.display = 'none'; setTarget(null); start = null; dragging = false; });
    btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); autoPlace({ ...item }); } });
    btn.addEventListener('click', e => { if (e.detail === 0) return; e.preventDefault(); });
  }

  /* letras */
  $('#letters').addEventListener('submit', e => {
    e.preventDefault();
    const inp = $('#letterInput');
    const chars = inp.value.toUpperCase().replace(/[^A-ZÀ-Ú0-9]/g, '').split('');
    if (!chars.length) { inp.focus(); toast('Escreva a inicial ou o nome.'); return; }
    chars.forEach(ch => autoPlace({ kind: 'letter', char: ch }));
    inp.value = ''; inp.blur();
  });

  /* ================= pedido completo ================= */
  const LADO = ['Pé esquerdo', 'Pé direito'];
  let refreshSend = () => {};
  state.qty = 1; state.sizes = [''];
  const who = $('#who');

  function summary() {
    const counts = new Map(); const letters = [];
    for (const it of state.placed.values()) {
      if (it.kind === 'letter') letters.push(it.char);
      else if (INFO[it.id]) counts.set(it.id, (counts.get(it.id) || 0) + 1);
    }
    let unit = BASE; const items = [];
    counts.forEach((n, id) => { const p = INFO[id]; unit += n * p.price; items.push({ n, nome: p.nome, tipo: TIPOS[p.tipo].curto, price: p.price }); });
    const lp = PRECOS.letra ?? 5;
    if (letters.length) unit += letters.length * lp;
    return { unit, total: unit * state.qty, items, letters, lp, count: state.placed.size };
  }
  // o que vai em cada pé, na ordem dos furos
  function perFoot() {
    return [0, 1].map(si => [...state.placed.entries()].filter(([k]) => k.startsWith(si + '-'))
      .sort((a, b) => ORDER.indexOf(+a[0].split('-')[1]) - ORDER.indexOf(+b[0].split('-')[1]))
      .map(([, it]) => (it.kind === 'letter' ? `letra ${it.char}` : INFO[it.id]?.nome)).filter(Boolean));
  }

  let shown = BASE;
  function update() {
    const { total, count } = summary();
    const out = $('#total');
    if (G) {
      const o = { v: shown };
      G.to(o, { v: total, duration: .45, ease: 'power2.out', onUpdate: () => (out.textContent = brl(Math.round(o.v))) });
      if (total !== shown) G.fromTo(out, { scale: 1.15, rotation: -3 }, { scale: 1, rotation: 0, duration: .5, ease: 'back.out(3)' });
    } else out.textContent = brl(total);
    shown = total;
    const pares = state.qty > 1 ? ` · ${state.qty} pares` : '';
    $('#detail').textContent = (count ? `Babuche ${state.color.name.toLowerCase()} + ${count} ${count === 1 ? 'boton' : 'botons'}` : 'Babuche sem personalização') + pares;
    const per = [0, 1].map(si => [...state.placed.keys()].filter(k => k.startsWith(si + '-')).length);
    $('#stageCount').textContent = count ? `${per[0]} + ${per[1]} botons` : '0 botons';
    save(); refreshSend();
  }

  /* quantidade e numeração (toque no número) */
  const SIZES = { Infantil: ['21/22', '23/24', '25/26', '27/28', '29/30', '31/32', '33/34'], Adulto: ['35/36', '37/38', '39/40', '41/42', '43/44'] };
  let curPair = 0;
  function renderSizes() {
    state.sizes.length = state.qty;
    for (let i = 0; i < state.qty; i++) state.sizes[i] = state.sizes[i] || '';
    curPair = Math.min(curPair, state.qty - 1);
    const pt = $('#pairTabs');
    pt.hidden = state.qty < 2;
    pt.innerHTML = state.sizes.map((v, i) => `<button type="button" role="tab" aria-selected="${i === curPair}" data-p="${i}">Par ${i + 1}<b>${v || '—'}</b></button>`).join('');
    $$('button', pt).forEach(b => b.addEventListener('click', () => { curPair = +b.dataset.p; renderSizes(); }));
    const cur = state.sizes[curPair];
    $('#sizeGrid').innerHTML = Object.entries(SIZES).map(([g, list]) => `<p class="sizegrid__h">${g}</p><div class="sizegrid__row">${list.map(v => `<button type="button" class="szc" aria-pressed="${cur === v}" data-v="${v}">${v}</button>`).join('')}</div>`).join('')
      + `<button type="button" class="szc szc--help" aria-pressed="${cur === '?'}" data-v="?">Não sei, quero ajuda</button>`;
    $$('#sizeGrid .szc').forEach(b => b.addEventListener('click', () => {
      state.sizes[curPair] = b.dataset.v;
      const nextEmpty = state.sizes.findIndex(v => !v); // já pula pro próximo par sem número
      if (nextEmpty >= 0) curPair = nextEmpty;
      renderSizes(); save();
      if (G) G.fromTo(b, { scale: .85 }, { scale: 1, duration: .35, ease: 'back.out(3)' });
    }));
    $('#qty').textContent = state.qty;
    $('#qtyMinus').disabled = state.qty <= 1; $('#qtyPlus').disabled = state.qty >= 6;
  }
  const sizeTxt = v => (!v || v === '?' ? 'não sei, quero ajuda' : v);
  const setQty = q => { const n = Math.max(1, Math.min(6, q)); state.qty = n; state.sizes.length = n; const e = [...Array(n).keys()].find(i => !state.sizes[i]); curPair = e ?? Math.min(curPair, n - 1); renderSizes(); update(); if (G) G.fromTo('#qty', { scale: 1.5 }, { scale: 1, duration: .4, ease: 'back.out(3)' }); };
  $('#qtyMinus').addEventListener('click', () => setQty(state.qty - 1));
  $('#qtyPlus').addEventListener('click', () => setQty(state.qty + 1));

  /* dados da pessoa */
  const syncReceber = () => { $('#bairroFld').hidden = who.receber.value !== 'entrega'; };
  who.addEventListener('change', () => { syncReceber(); save(); refreshSend(); });
  who.addEventListener('input', () => { save(); refreshSend(); });
  who.addEventListener('submit', e => e.preventDefault());

  $('#clear').addEventListener('click', () => [...state.placed.keys()].forEach(removeAt));

  /* guardar o par (recarregar não perde) e link do par montado */
  const b64 = { enc: o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
    dec: t => JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))))) };
  const pack = () => ({ c: COLORS.indexOf(state.color), p: [...state.placed].map(([k, it]) => [k, it.kind === 'letter' ? '#' + it.char : it.id]), q: state.qty, s: state.sizes });
  let restoring = false;
  function save() {
    if (restoring) return;
    try { localStorage.setItem('babuche-par', JSON.stringify({ ...pack(), who: { nome: who.nome.value, receber: who.receber.value, bairro: who.bairro.value, obs: who.obs.value } })); } catch { /* modo privado */ }
  }
  function restore(d) {
    if (!d || !Array.isArray(d.p)) return false;
    restoring = true;
    const c = COLORS[d.c] || COLORS[0];
    state.color = c;
    $$('.swatch', sw).forEach((x, k) => x.setAttribute('aria-pressed', String(COLORS[k] === c)));
    [...state.placed.keys()].forEach(k => { state.placed.delete(k); $(`[data-key="${k}"]`, pinsG)?.remove(); });
    d.p.forEach(([k, v]) => {
      const it = String(v).startsWith('#') ? { kind: 'letter', char: String(v).slice(1, 2) } : { kind: 'pin', id: v };
      if (it.kind === 'pin' && !INFO[it.id]) return; // boton que saiu do catálogo
      state.placed.set(k, it); drawPlaced(k, it, false);
    });
    state.qty = Math.max(1, Math.min(6, d.q || 1)); state.sizes = Array.isArray(d.s) ? d.s.slice(0, state.qty) : [''];
    if (d.who) for (const f of ['nome', 'bairro', 'obs']) if (d.who[f]) who[f].value = d.who[f];
    if (d.who?.receber) who.receber.value = d.who.receber;
    restoring = false;
    return true;
  }
  const shareUrl = () => `${location.origin}${location.pathname}?par=${b64.enc(pack())}#monte`;

  /* revisar e mandar pro WhatsApp da loja */
  const WPP = String(CAT.loja?.whatsapp || '').replace(/\D/g, '');
  const WPP_NUM = WPP ? (WPP.startsWith('55') ? WPP : '55' + WPP) : '';
  function message() {
    const sm = summary(), feet = perFoot();
    const receber = who.receber.value === 'entrega' ? `Entrega${who.bairro.value.trim() ? ` em ${who.bairro.value.trim()}` : ''} (combinar valor)` : 'Retirar na loja';
    const sizes = state.sizes.map((v, i) => `${state.qty > 1 ? `Par ${i + 1}: ` : ''}${sizeTxt(v)}`).join(' · ');
    const L = [
      'Olá, Babuche Storee! Montei meu pedido no site 💖', '',
      `*Nome:* ${who.nome.value.trim()}`,
      `*Babuche:* ${state.color.name}${state.qty > 1 ? ` · ${state.qty} pares iguais` : ''}`,
      `*Numeração:* ${sizes}`, '',
      '*Botons de cada par:*',
      ...feet.map((f, i) => `${LADO[i]}: ${f.length ? f.join(', ') : 'sem botons'}`), '',
      '*Valores (por par):*',
      `• Babuche ${brl(BASE)}`,
      ...sm.items.map(it => `• ${it.n}x ${it.nome} (${it.tipo}) ${brl(it.n * it.price)}`),
      ...(sm.letters.length ? [`• ${sm.letters.length}x letra (${sm.letters.join(' ')}) ${brl(sm.letters.length * sm.lp)}`] : []),
      '',
      `*Total estimado:* ${brl(sm.total)}${state.qty > 1 ? ` (${state.qty} x ${brl(sm.unit)})` : ''}`,
      `*Receber:* ${receber}`,
      ...(who.obs.value.trim() ? [`*Recado:* ${who.obs.value.trim()}`] : []), '',
      `Ver meu par montado: ${shareUrl()}`,
    ];
    return L.join('\n');
  }

  /* passo 4: resumo e envio (o link já fica pronto, o toque abre direto) */
  const sendBtn = $('#send');
  refreshSend = () => {
    const sm = summary(), feet = perFoot();
    const row = (t, d) => `<div><dt>${t}</dt><dd>${d}</dd></div>`;
    $('#recap').innerHTML = `<dl>${[
      row('Babuche', `${esc(state.color.name)}${state.qty > 1 ? ` · ${state.qty} pares` : ''}`),
      row('Numeração', state.sizes.map((v, i) => `${state.qty > 1 ? `Par ${i + 1}: ` : ''}${sizeTxt(v)}`).join('<br>')),
      ...feet.map((f, i) => row(LADO[i], f.length ? esc(f.join(', ')) : 'sem botons')),
    ].join('')}</dl><p class="recap__total"><span>Total</span><b>${brl(sm.total)}</b></p>`;
    const msg = message();
    if (WPP_NUM) {
      sendBtn.href = `https://wa.me/${WPP_NUM}?text=${encodeURIComponent(msg)}`;
      $('#sendNote').textContent = 'O pedido vai pronto pro WhatsApp da loja. Lá, é só tocar em enviar.';
    } else {
      sendBtn.href = 'https://wa.me/message/SSOZRCM6Q7IFG1';
      $('#sendNote').textContent = 'Ao tocar, o pedido é copiado. Na conversa da loja, é só colar e enviar.';
    }
    sendBtn._msg = msg;
  };
  sendBtn.addEventListener('click', e => {
    if (!who.nome.value.trim()) {
      e.preventDefault();
      toast('Escreva seu nome pra loja saber de quem é o pedido.');
      who.nome.focus();
      if (G) G.fromTo(who.nome, { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1.2, .3)' });
      return;
    }
    if (WPP_NUM) toast('Abrindo o WhatsApp da loja…');
    else navigator.clipboard?.writeText(sendBtn._msg).then(() => toast('Pedido copiado! Cole na conversa e envie.'), () => {});
  });

  /* passo a passo */
  const wiz = $('#wiz'), stepsEl = $$('.wiz__step', wiz), stepBtns = $$('.wiz__steps [data-go]', wiz);
  const NEXT = ['Próximo', 'Próximo', 'Próximo'];
  let step = 0;
  function go(n, scroll = true) {
    step = Math.max(0, Math.min(3, n));
    stepsEl.forEach((s, k) => (s.hidden = k !== step));
    stepBtns.forEach((b, k) => { b.toggleAttribute('aria-current', k === step); if (k === step) b.setAttribute('aria-current', 'step'); b.classList.toggle('is-done', k < step); });
    $('#wizBack').hidden = step === 0;
    $('#wizNext').hidden = step === 3;
    $('#wizNext').textContent = NEXT[step] || '';
    wiz.classList.toggle('is-last', step === 3);
    $('.builder__grid').classList.toggle('on-pins', step === 1);
    if (step === 3) refreshSend();
    if (G) G.fromTo(stepsEl[step], { x: 24, opacity: 0 }, { x: 0, opacity: 1, duration: .35, ease: 'power2.out', clearProps: 'all' });
    if (scroll) {
      const mobile = matchMedia('(max-width: 1060px)').matches;
      const target = mobile ? wiz : $('.builder__grid');
      // no celular, no passo dos botons o par fica grudado em cima: desconta a altura dele
      const y = target.getBoundingClientRect().top + scrollY - 84 - (mobile && step === 1 ? $('.stage').offsetHeight + 8 : 0);
      if (Math.abs(y - scrollY) > 40) scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }
  }
  stepBtns.forEach((b, k) => b.addEventListener('click', () => go(k)));
  $('#wizNext').addEventListener('click', () => go(step + 1));
  $('#wizBack').addEventListener('click', () => go(step - 1));

  let tt;
  function toast(t) { const n = $('#toast'); n.textContent = t; n.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => n.classList.remove('is-on'), 3400); }

  /* começo: par compartilhado no link > par guardado > exemplo */
  paintPair(); paintBabu(); if (TABS.length) renderTray(TABS[0]);
  let started = false;
  const fromLink = new URLSearchParams(location.search).get('par');
  if (fromLink) {
    try {
      started = restore(b64.dec(fromLink));
      if (started) { $('#shared').hidden = false; }
    } catch (e) { console.warn('Link do par inválido', e); }
  }
  if (!started) { try { started = restore(JSON.parse(localStorage.getItem('babuche-par') || 'null')); } catch { /* nada guardado */ } }
  if (!started) {
    // exemplo inicial: 3 em cada pé, como a maioria pede
    [[`0-${ORDER[0]}`, pick('3d')], [`0-${ORDER[1]}`, pick('emb', 0)], [`0-${ORDER[2]}`, pick('emb', 2)],
     [`1-${ORDER[0]}`, pick('3d')], [`1-${ORDER[1]}`, pick('emb', 7)]]
      .filter(([, id]) => INFO[id]).map(([k, id]) => [k, { kind: 'pin', id }])
      .concat([[`1-${ORDER[2]}`, { kind: 'letter', char: 'M' }]])
      .forEach(([k, it]) => { state.placed.set(k, it); drawPlaced(k, it, false); });
  }
  paintPair(); paintBabu(); renderSizes(); syncReceber(); go(0, false);
  $('#sharedX').addEventListener('click', () => { $('#shared').hidden = true; history.replaceState(null, '', location.pathname + '#monte'); });

  /* preços em todo o site */
  $$('[data-preco]').forEach(n => { const v = PRECOS[n.dataset.preco]; if (v != null) n.textContent = brlS(v); });
  $$('[data-icon]').forEach(n => { const id = pick(n.dataset.icon); if (id) n.innerHTML = `<img src="${esc(INFO[id].url)}" alt="">`; });
  update();

  /* ================= Cartela de adesivos (vitrine do painel) ================= */
  const sheetList = $('.stickers');
  if (CAT.posts?.length) {
    sheetList.innerHTML = CAT.posts.map(p => `<li class="stk" data-tags="${esc((p.tags || []).join(' '))}"><a href="${esc(p.link || 'https://www.instagram.com/babuche_storee/')}" target="_blank" rel="noopener"><span class="stk__img"><img src="${esc(fotoUrl(p.foto))}" alt="${esc(p.alt || p.titulo)}" loading="lazy"></span><span class="stk__name">${esc(p.titulo)}</span></a></li>`).join('');
  }
  const stks = $$('.stk');
  $$('.fchip').forEach(c => { if (c.dataset.f !== 'all' && !stks.some(s => s.dataset.tags.split(' ').includes(c.dataset.f))) c.hidden = true; });
  let filtering = null;
  function applyFilter(f) {
    const match = s => f === 'all' || s.dataset.tags.split(' ').includes(f);
    if (!G) { stks.forEach(s => (s.hidden = !match(s))); return; }
    let guard = 0; while (filtering && guard++ < 5) filtering.progress(1);
    const leaving = stks.filter(s => !s.hidden && !match(s));
    const entering = stks.filter(s => s.hidden && match(s));
    const staying = stks.filter(s => !s.hidden && match(s));
    const relayout = () => {
      // posição antes, troca, e anima a diferença (sem tirar do fluxo)
      const before = new Map(staying.map(s => [s, s.getBoundingClientRect()]));
      const h0 = sheetList.offsetHeight;
      leaving.forEach(s => { s.hidden = true; G.set(s, { clearProps: 'all' }); });
      entering.forEach(s => (s.hidden = false));
      const h1 = sheetList.offsetHeight;
      const tl = G.timeline({ onComplete: () => { G.set([...staying, ...entering, sheetList], { clearProps: 'all' }); filtering = null; window.ScrollTrigger?.refresh(); } });
      if (h1 < h0) tl.fromTo(sheetList, { height: h0 }, { height: h1, duration: .7, ease: 'power2.inOut' }, 0);
      staying.forEach(s => {
        const a = before.get(s), b = s.getBoundingClientRect();
        tl.from(s, { x: a.left - b.left, y: a.top - b.top, duration: .55, ease: 'back.out(1.3)' }, 0);
      });
      tl.fromTo(entering, { scale: 0, rotation: -15, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: .5, ease: 'back.out(2.2)', stagger: .05 }, .1);
      filtering = tl;
    };
    if (leaving.length) {
      filtering = G.to(leaving, { scale: 0, rotation: 15, opacity: 0, duration: .22, ease: 'power2.in', stagger: .02, onComplete: () => { filtering = null; relayout(); } });
    } else relayout();
  }
  $$('.fchip').forEach(chip => chip.addEventListener('click', () => {
    $$('.fchip').forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    applyFilter(chip.dataset.f);
  }));

  /* ================= Bandeirinhas ================= */
  const bunt = $('#bunting');
  if (bunt) {
    const cols = ['#FF5A6E', '#FFD84D', '#7EC8FF', '#FF8DBB', '#FFFFFF', '#6FD08C'];
    const N = 22, W = 1440;
    const yAt = x => 14 + 42 * Math.sin(Math.PI * x / W);
    el('path', { d: `M0 ${yAt(0)} Q ${W / 2} ${14 + 84} ${W} ${yAt(W)}`, fill: 'none', stroke: INK, 'stroke-width': 4 }, bunt);
    for (let k = 0; k < N; k++) {
      const x = (k + .5) * W / N; const y = yAt(x);
      el('path', { class: 'flag', d: `M${x - 24} ${y - 2}L${x + 24} ${y + 1}L${x} ${y + 50}Z`, fill: cols[k % cols.length], stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round' }, bunt);
    }
  }

  /* ================= Nav, menu, barra ================= */
  const nav = $('.nav');
  addEventListener('scroll', () => nav.classList.toggle('is-scrolled', scrollY > 8), { passive: true });
  const mb = $('.menu-btn'), mm = $('#mmenu');
  const setMenu = open => { mb.setAttribute('aria-expanded', String(open)); mb.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu'); mm.classList.toggle('is-open', open); };
  mb.addEventListener('click', () => setMenu(mb.getAttribute('aria-expanded') !== 'true'));
  $$('a', mm).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  const links = $$('.nav__links a');
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) links.forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => io.observe(s));
  const bar = $('.phonebar');
  // a barra do WhatsApp some no topo e dentro do montador (lá o pedido tem botão próprio)
  const vis = { hero: true, monte: false };
  const io2 = new IntersectionObserver(es => { es.forEach(en => (vis[en.target.id === 'monte' ? 'monte' : 'hero'] = en.isIntersecting)); bar.classList.toggle('is-on', !vis.hero && !vis.monte); });
  io2.observe($('.hero')); io2.observe($('#monte'));
  $('#year').textContent = new Date().getFullYear();

  /* ================= Movimento ================= */
  const BABU_START = [[0, pick('emb', 0)], [5, pick('ouro', 0)], [7, pick('emb', 6)], [2, pick('3d', 0)], [10, pick('3d', 2)]];
  if (!G) {
    unwait();
    BABU_START.slice(0, 4).forEach(([i, id]) => babuPin(i, id));
    return;
  }
  G.registerPlugin(ScrollTrigger);

  // entrada: a Babu cai, amassa e os pins chovem
  const tl = G.timeline({ defaults: { ease: 'power3.out', clearProps: 'transform,opacity' } });
  G.delayedCall(0, unwait);
  tl.from('.pill', { y: -30, opacity: 0, duration: .5, ease: 'back.out(2)' })
    .from('.hero h1 .w', { y: 60, scale: .6, rotation: () => G.utils.random(-8, 8), opacity: 0, duration: .7, stagger: .12, ease: 'back.out(2.2)' }, '<.1')
    .from('.hero__sub', { y: 20, opacity: 0, duration: .5 }, '-=.3')
    .from('.hero__actions .btn', { y: 30, scale: .8, opacity: 0, duration: .5, stagger: .08, ease: 'back.out(2.5)' }, '-=.3')
    .from('.babu', { y: -420, duration: .7, ease: 'power2.in' }, .2)
    .to('.babu__body', { scaleY: .8, scaleX: 1.12, duration: .12, ease: 'power2.out' }, .9)
    .to('.babu__body', { scaleY: 1, scaleX: 1, duration: .8, ease: 'elastic.out(1.2, .3)' }, 1.02)
    .from('.babu__shadow', { scale: .3, opacity: 0, transformOrigin: '50% 50%', duration: .7, ease: 'power2.in' }, .2)
    .call(() => BABU_START.forEach(([i, id], k) => setTimeout(() => babuPin(i, id, 'rain'), k * 140)), null, 1.1)
    .from('.bubble', { scale: 0, rotation: -20, duration: .5, ease: 'back.out(3)' }, 1.9)
    .from('.price-sticker', { scale: 0, rotation: -90, duration: .6, ease: 'back.out(2.5)' }, 1.6)
    .from('.spark', { scale: 0, duration: .5, stagger: .1, ease: 'back.out(3)' }, 1.4)
    .from('.cloud', { x: i => (i % 2 ? 120 : -120), opacity: 0, duration: 1.2, stagger: .1 }, 0);

  // vida própria: respira, pisca, nuvens e brilhos
  G.to('.babu__body', { scaleY: 1.025, duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 2.2 });
  const blink = () => { G.to('.babu__eyes', { scaleY: .1, duration: .07, yoyo: true, repeat: 1, ease: 'power1.inOut' }); G.delayedCall(G.utils.random(2, 4.5), blink); };
  G.delayedCall(2.6, blink);
  G.to('.bubble', { y: -8, duration: 1.1, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 2.4 });
  $$('.cloud').forEach((c, k) => G.to(c, { x: k % 2 ? -40 : 40, duration: 6 + k * 2, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
  $$('.spark').forEach((s, k) => G.to(s, { rotation: 180, scale: 1.2, duration: 1.6 + k * .4, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
  G.to('.price-sticker', { rotation: 18, duration: 1.8, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 2.4 });

  // olhos seguem o mouse
  if (matchMedia('(pointer: fine)').matches) {
    const ex = G.quickTo('.babu__eyes', 'x', { duration: .4 }), ey = G.quickTo('.babu__eyes', 'y', { duration: .4 });
    addEventListener('pointermove', e => {
      const r = babu.getBoundingClientRect();
      const cx = r.left + r.width * .8, cy = r.top + r.height * .64;
      const a = Math.atan2(e.clientY - cy, e.clientX - cx);
      ex(Math.cos(a) * 4); ey(Math.sin(a) * 3);
    });
  }

  // rolagem: cada coisa chega pulando
  const pop = (targets, trigger, extra = {}) => G.from(targets, { y: 50, scale: .85, opacity: 0, duration: .7, ease: 'back.out(1.8)', stagger: .08, clearProps: 'transform,opacity', ...extra, scrollTrigger: { trigger, start: 'top 82%' } });
  $$('section .head').forEach(h => pop(h.children, h));
  pop('.stage', '.builder__grid');
  pop('.wiz', '.builder__grid');
  pop('.stk', '.stickers', { y: 40, scale: .5, rotation: () => G.utils.random(-18, 18), ease: 'back.out(2)', duration: .7, stagger: .07 });
  pop('.filters .fchip', '.filters', { y: 20, stagger: .05 });
  pop('.giftbox', '.gift');
  G.from('.giftbox__bow', { scale: 0, rotation: -40, duration: .8, ease: 'elastic.out(1, .4)', scrollTrigger: { trigger: '.gift', start: 'top 70%' } });
  pop('.gift__text > *', '.gift__text');
  pop('.ptag', '.tags', { y: -60, rotation: () => G.utils.random(-25, 25), ease: 'elastic.out(1, .5)', duration: 1.2, stagger: .1 });
  pop('.party__text > *', '.party__text');
  G.from('.balloon', { y: 200, opacity: 0, duration: 1.4, stagger: .15, ease: 'power2.out', scrollTrigger: { trigger: '.party__art', start: 'top 85%' } });
  $$('.balloon').forEach((b, k) => G.to(b, { rotation: k % 2 ? 5 : -5, y: -8, duration: 2 + k * .3, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
  G.from('#bunting .flag', { scaleY: 0, duration: .6, stagger: .03, ease: 'back.out(3)', scrollTrigger: { trigger: '.party', start: 'top 75%' } });
  $$('#bunting .flag').forEach((f, k) => G.to(f, { rotation: k % 2 ? 6 : -6, duration: 1.2 + (k % 4) * .2, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: k * .05 }));
  pop('.visit__text > *', '.visit__text');
  G.from('.shop svg', { y: 80, scale: .7, opacity: 0, duration: 1, ease: 'back.out(1.7)', scrollTrigger: { trigger: '.shop', start: 'top 85%' } });
  G.from('.awning', { scaleY: 0, transformOrigin: '50% 0%', duration: .7, ease: 'back.out(3)', scrollTrigger: { trigger: '.shop', start: 'top 70%' } });
})();
