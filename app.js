import { loadCatalog, fotoUrl, precoDe, TIPOS } from './store.js';
import { calcularPedido, GRADES, definirGrades, descreverCombo, faltaPraCombo } from './preco.js';
import { completarLoja, frete, TEXTOS, linkInsta, linkMapa, linkWpp, numeroWpp, PALETAS, SAUDACAO } from './loja.js';
import { ordemFuros, ladoDe, novoPar, codificar, decodificar, limpar, LEGADO_ORDEM } from './carrinho.js';
import { montarPalco } from './palco-foto.js';
import { fotoDoPedido } from './foto-pedido.js';
import { parDoKit } from './kits.js';
import { escalas, furosDoNome } from './arrumar.js';
import { assarBoton, botonPronto, FOLGA } from './assar.js';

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

  /* ================= Configurações da loja (painel, aba Site) ================= */
  const LOJA = completarLoja(CAT.loja);
  definirGrades(LOJA.grades);
  for (const [k, v] of Object.entries(PALETAS[LOJA.paleta]?.cores || {})) document.documentElement.style.setProperty(`--${k}`, v);
  TEXTOS.forEach(({ k }) => {
    const t = String(LOJA.textos[k] || '').trim(), n = $(`[data-t="${k}"]`);
    if (t && n) n.innerHTML = esc(t).replace(/\{preco\}/g, '<b data-preco="babuche"></b>');
  });
  $$('[data-loja]').forEach(n => { if (LOJA[n.dataset.loja]) n.textContent = LOJA[n.dataset.loja]; });
  $$('[data-foto]').forEach(n => { const f = LOJA.fotos[n.dataset.foto]; if (f) { n.src = fotoUrl(f); if (n.dataset.foto === 'presente') n.alt = LOJA.textos.preTitulo || 'Babuches personalizadas pra presente'; } });
  const LINKS = { wpp: linkWpp(LOJA), insta: linkInsta(LOJA), mapa: linkMapa(LOJA) };
  $$('[data-link]').forEach(n => (n.href = LINKS[n.dataset.link]));
  if (LOJA.horario) { $('#horario').textContent = LOJA.horario; $('#horario').hidden = false; }
  const PAUSA = LOJA.pausa.ligado ? LOJA.pausa.texto.trim() || 'No momento a loja não está recebendo pedidos pelo site.' : '';
  const AVISO = PAUSA || (LOJA.aviso.ligado ? LOJA.aviso.texto.trim() : '');
  if (AVISO) { $('#aviso').textContent = AVISO; $('#aviso').hidden = false; }
  for (const [k, sel] of [['vitrine', '#vitrine'], ['presente', '.gift'], ['festas', '#festas']]) {
    if (LOJA.secoes[k]) continue;
    const sec = $(sel), antes = sec.previousElementSibling;
    // a onda da seção de cima passa a ter a cor da seção que vem agora
    if (antes && sec.style.getPropertyValue('--next')) antes.style.setProperty('--next', sec.style.getPropertyValue('--next'));
    if (sec.id) $$(`a[href="#${sec.id}"]`).forEach(a => a.remove());
    sec.remove();
  }

  /* ================= Dados ================= */
  // reserva, caso a loja ainda não tenha modelos cadastrados
  const CORES_PADRAO = [
    { nome: 'Rosa', hex: '#FF9EC6' }, { nome: 'Rosa bebê', hex: '#FFD6CF' }, { nome: 'Branco', hex: '#FBF8F4' }, { nome: 'Cinza', hex: '#A3A7AF' },
    { nome: 'Preto', hex: '#45434D' }, { nome: 'Verde', hex: '#33C172' }, { nome: 'Azul bebê', hex: '#A8D8FF' }, { nome: 'Lilás', hex: '#D2B8F5' },
  ];
  // botons reais, vindos do painel da loja
  const PINS = {};
  for (const t in TIPOS) PINS[t] = [];
  CAT.pins.forEach(p => PINS[p.tipo]?.push(p));
  const INFO = {};
  CAT.pins.forEach(p => (INFO[p.id] = { ...p, url: fotoUrl(p.foto), price: precoDe(p, PRECOS) }));
  const TABS = Object.keys(PINS).filter(t => PINS[t].length);
  const pick = (t, k = 0) => PINS[t]?.[k]?.id ?? PINS[t]?.[0]?.id;
  // boton com contorno: usa a imagem pronta; enquanto ela não existe, o filtro faz o mesmo desenho
  function pinImage(id, size, parent) {
    const url = INFO[id].url, n = el('image', { preserveAspectRatio: 'xMidYMid meet' }, parent);
    const por = (href, lado) => { n.setAttribute('href', href); n.setAttribute('x', -lado / 2); n.setAttribute('y', -lado / 2); n.setAttribute('width', lado); n.setAttribute('height', lado); };
    const pronto = botonPronto(url);
    if (pronto) { por(pronto, size * FOLGA); return n; }
    por(url, size); n.setAttribute('filter', 'url(#sticker)');
    assarBoton(url).then(u => { n.removeAttribute('filter'); por(u, size * FOLGA); }, () => { /* fica com o filtro */ });
    return n;
  }
  // a mesma imagem pronta nas listas, no lugar de cinco sombras CSS por boton
  const assarImg = img => assarBoton(img.getAttribute('src')).then(u => { img.src = u; img.classList.add('assado'); }, () => {});
  const ALL_PINS = Object.keys(INFO);

  // modelos, cores e combos, vindos do painel
  const MODELOS = CAT.modelos?.length ? CAT.modelos : [{ id: 'tradicional', nome: 'Babuche', preco: BASE, grades: ['Infantil', 'Adulto'], ativo: true, furos: [], cores: CORES_PADRAO }];
  const MOD = Object.fromEntries(MODELOS.map(m => [m.id, m]));
  const PLETRA = PRECOS.letra ?? 5;
  const CTX = { modelos: MOD, pins: Object.fromEntries(Object.entries(INFO).map(([id, p]) => [id, { nome: p.nome, tipo: p.tipo, price: p.price }])), precoLetra: PLETRA, combos: CAT.combos || [] };
  const CATC = { modelos: MODELOS, pins: INFO };
  let pedido = { pares: [], atual: 0 };
  const par = () => pedido.pares[pedido.atual];
  const modeloAtual = () => MOD[par()?.modelo] || MODELOS[0];
  function corAtual() { const m = modeloAtual(); return m.cores?.find(c => c.nome === par()?.cor) || m.cores?.[0] || CORES_PADRAO[0]; }

  /* ================= Babu, a mascote ================= */
  const babu = $('#babu');
  const BABU_HOLES = [[248, 101], [282, 95], [316, 101], [346, 116], [228, 130], [261, 126], [294, 128], [327, 136], [358, 150], [244, 157], [276, 157], [308, 160]];
  const babuHoles = $('#babuHoles');
  const babuPins = $('#babuPins');
  const babuFill = new Map();
  BABU_HOLES.forEach(([x, y]) => el('ellipse', { cx: x, cy: y, rx: 10.5, ry: 7.5, stroke: INK, 'stroke-width': 3, class: 'bh' }, babuHoles));
  let BABU_PIN = BABU_HOLES.map(() => 38);

  // com a foto de um modelo cadastrada, o topo mostra a babuche de verdade no lugar do desenho
  const HERO = MODELOS.find(m => m.foto && m.furos?.length >= 5);
  let heroPalco = null;
  if (babu && HERO) {
    const body = $('.babu__body', babu);
    [...body.children].forEach(n => { if (n !== babuPins) n.remove(); });
    heroPalco = montarPalco($('svg', babu), HERO, { hex: corAtual().hex });
    body.insertBefore(heroPalco.g, babuPins);
    BABU_HOLES.splice(0, Infinity, ...heroPalco.furos.map(f => [f.x, f.y]));
    BABU_PIN = heroPalco.furos.map(f => f.r * 2.1);
    babu.classList.add('babu--foto');
    babu.setAttribute('aria-label', 'Babuche de exemplo. Toque para colocar um boton nela');
  }

  function paintBabu() {
    if (heroPalco) { heroPalco.setCor({ hex: corAtual().hex }); return; }
    const c = corAtual().hex;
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

  function babuPin(i, id) {
    if (!INFO[id]) return;
    const [x, y] = BABU_HOLES[i];
    const g = el('g', { transform: `translate(${x} ${y})` }, babuPins);
    const inner = el('g', {}, g);
    pinImage(id, BABU_PIN[i], inner);
    babuFill.set(i, g);
    if (G) G.fromTo(inner, { scale: 0, rotation: -60, transformOrigin: '50% 50%' }, { scale: 1, rotation: 0, duration: .55, ease: 'back.out(3)' });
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

  /* ================= Montador ================= */
  // desenho de reserva (vista de cima), usado quando o modelo ainda não tem foto
  const OUTLINE = 'M100 10C150 10 186 48 189 108C193 188 176 248 171 300C166 360 151 410 100 412C49 410 34 360 29 300C24 248 7 188 11 108C14 48 50 10 100 10Z';
  const OPENING = 'M100 214C140 214 153 258 151 310C149 368 131 398 100 398C69 398 51 368 49 310C47 258 60 214 100 214Z';
  const FOOTBED = 'M100 228C131 228 141 263 140 308C139 358 125 384 100 384C75 384 61 358 60 308C59 263 69 228 100 228Z';
  const HOLES = [];
  [[56, [80, 120]], [92, [60, 100, 140]], [128, [40, 80, 120, 160]], [164, [60, 100, 140]], [200, [36, 164]]]
    .forEach(([y, xs]) => xs.forEach(x => HOLES.push([x, y])));
  const SHOES = [
    { toPair: ([x, y]) => [220 - x, 12 + y], transform: 'translate(220 12) scale(-1 1)' },
    { toPair: ([x, y]) => [240 + x, 12 + y], transform: 'translate(240 12)' },
  ];
  // no desenho, cada furo k = pé × 14 + furo; a ordem abre do meio do bico, alternando os pés
  const ORDEM_DESENHO = LEGADO_ORDEM.flatMap(i => [i, 14 + i]);

  const svg = $('#pair');
  const shoesG = $('#shoes');
  const alvosG = el('g', { class: 'alvos' }, svg);
  const pinsG = el('g', { id: 'pins' }, svg);
  let parts = [], geo = null, palco = null, svgAltura = 440, zoomT = null;
  let step = 0; // passo aberto do montador
  let escolha = null; // lugar escolhido na babuche: { furo: k } ou { pin: k }

  function desenharDesenho() {
    parts = [];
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
      const holes = HOLES.map(([x, y]) => el('circle', { cx: x, cy: y, r: 9, stroke: INK, 'stroke-width': 2.8, class: 'hole' }, g));
      parts.push({ body, opening, bed, strap, rivets, holes });
    });
    geo = {
      n: 28,
      pos: k => { const [x, y] = SHOES[(k / 14) | 0].toPair(HOLES[k % 14]); return { x, y, r: 20, lado: (k / 14) | 0 }; },
      ordem: ORDEM_DESENHO,
      alvo: k => parts[(k / 14) | 0].holes[k % 14],
    };
  }

  // monta o palco do par atual: foto do modelo (ou o desenho) e os botons dele
  function montar() {
    const m = modeloAtual();
    if (escolha) escolher(null);
    palco?.destruir(); palco = null;
    shoesG.innerHTML = ''; alvosG.innerHTML = ''; pinsG.innerHTML = '';
    zoomT?.kill(); zoomT = null;
    svgAltura = m.foto ? Math.round(444 / (m.aspecto || 1.6)) + 16 : 440;
    if (m.foto) {
      svg.setAttribute('viewBox', `0 0 460 ${svgAltura}`);
      palco = montarPalco(svg, m, corAtual());
    } else svg.setAttribute('viewBox', '0 0 460 440');
    if (palco) {
      const alvos = palco.furos.map((f, i) => {
        const c = el('circle', { cx: f.x, cy: f.y, r: Math.max(6, f.r * .5), class: 'alvo', tabindex: 0, role: 'button', 'aria-label': `Escolher o furo ${i + 1} (${f.lado ? 'pé direito' : 'pé esquerdo'})` }, alvosG);
        c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (step === 1) escolher(par().botons[i] ? { pin: i } : escolha?.furo === i ? null : { furo: i }); } });
        return c;
      });
      geo = { n: palco.furos.length, pos: k => palco.furos[k], ordem: ordemFuros(m.furos, m.divisa ?? .5), alvo: k => alvos[k] };
    } else desenharDesenho();
    svg.classList.toggle('is-foto', !!palco);
    paintPair();
    for (const [k, it] of Object.entries(par().botons)) if (+k < geo.n) drawPlaced(+k, it, false);
    ajustarTamanhos();
    if (step === 1) verPe(pe, false); else verPe(null, false);
    $('#semFuros').hidden = geo.n > 0;
  }

  function paintPair() {
    const m = modeloAtual(), c = corAtual();
    if (palco) palco.setCor(c);
    else {
      const deep = mix(c.hex, INK, .55);
      parts.forEach(p => {
        p.body.style.fill = c.hex;
        p.opening.style.fill = deep;
        p.bed.style.fill = mix(c.hex, INK, .2);
        p.strap.style.stroke = mix(c.hex, '#ffffff', .18);
        p.rivets.forEach(r => (r.style.fill = mix(c.hex, '#ffffff', .4)));
        p.holes.forEach(h => (h.style.fill = deep));
      });
    }
    $('#stageBadge').textContent = `${m.nome} · ${c.nome}`;
  }

  /* passo 1: modelo e cor */
  const precoMin = m => Math.min(m.preco, typeof m.precoInfantil === 'number' ? m.precoInfantil : m.preco);
  function renderModelos() {
    const box = $('#modelos');
    box.hidden = MODELOS.length < 2;
    box.innerHTML = MODELOS.map(m => `<button type="button" class="modelo" data-modelo="${esc(m.id)}" aria-pressed="${m.id === modeloAtual().id}">${m.mini || m.foto ? `<img src="${esc(fotoUrl(m.mini || m.foto))}" alt="" loading="lazy">` : ''}<b>${esc(m.nome)}</b><span class="modelo__preco">${precoMin(m) < m.preco ? '<small>desde</small> ' : ''}${brlS(precoMin(m))}</span></button>`).join('');
    $$('[data-modelo]', box).forEach(b => b.addEventListener('click', () => trocarModelo(b.dataset.modelo)));
  }
  function renderSwatches() {
    const sw = $('#swatches'), m = modeloAtual(), atual = corAtual();
    sw.innerHTML = (m.cores || []).map(c => `<button type="button" class="swatch" aria-pressed="${c.nome === atual.nome}"><i style="background:${esc(c.hex)}"></i><span>${esc(c.nome)}</span></button>`).join('');
    $$('.swatch', sw).forEach((b, k) => b.addEventListener('click', () => {
      par().cor = m.cores[k].nome;
      $$('.swatch', sw).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      paintPair(); paintBabu(); update();
      if (G) G.fromTo(svg, { y: 0 }, { y: -14, duration: .16, yoyo: true, repeat: 1, ease: 'power2.out' });
    }));
  }
  // troca o modelo do par: os botons mudam de furo na mesma ordem, pé por pé; o que não couber sai
  function trocarModelo(id) {
    const p = par(), velho = modeloAtual(), novo = MOD[id];
    if (!novo || novo.id === velho.id) return;
    const ladoDoVelho = k => geo.pos(k).lado;
    const ordemVelha = geo.ordem.filter(k => p.botons[k]);
    const ordemNova = ordemFuros(novo.furos || [], novo.divisa ?? .5);
    const livres = [0, 1].map(l => ordemNova.filter(k => ladoDe(novo.furos[k], novo.divisa ?? .5) === l));
    const botons = {}; let sobrou = 0;
    for (const k of ordemVelha) { const f = livres[ladoDoVelho(k)].shift(); if (f == null) sobrou++; else botons[f] = p.botons[k]; }
    p.modelo = novo.id; p.botons = botons;
    if (!novo.cores?.some(c => c.nome === p.cor)) p.cor = novo.cores?.[0]?.nome ?? '';
    if (p.tamanho && p.tamanho !== '?' && (novo.esgotados?.includes(p.tamanho) || !(novo.grades || []).some(g => GRADES[g]?.includes(p.tamanho)))) p.tamanho = '';
    if (sobrou) toast(sobrou === 1 ? 'Um boton não coube neste modelo.' : `${sobrou} botons não couberam neste modelo.`);
    montar(); renderModelos(); renderSwatches(); renderSizes(); paintBabu(); update();
  }

  /* bandeja */
  const tray = $('#tray');
  const tabsEl = $('#tabs');
  tabsEl.style.gridTemplateColumns = `repeat(${TABS.length + 1}, minmax(0, 1fr))`;
  tabsEl.innerHTML = TABS.map((t, k) => `<button type="button" role="tab" aria-selected="${k === 0}" data-tab="${t}">${t === 'ouro' ? 'Dourado' : t === 'emb' ? 'Borracha' : TIPOS[t].label}<b>${brlS(PRECOS[t])}</b></button>`).join('')
    + `<button type="button" role="tab" aria-selected="false" data-tab="letras">Letras<b>${brlS(PLETRA)}</b></button>`;
  let abaAtual = TABS[0];
  function renderTray(tab, lista = PINS[tab] || [], comPreco = false) {
    if (tab) abaAtual = tab;
    tray.innerHTML = '';
    tray.scrollTop = 0;
    if (!lista.length) tray.innerHTML = '<p class="tray__vazio">Nenhum boton com esse nome. Tente outra palavra.</p>';
    lista.forEach(p => {
      const info = INFO[p.id];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pinbtn'; b.dataset.pin = p.id;
      b.setAttribute('aria-label', `Colocar ${info.nome}, ${TIPOS[p.tipo].curto}, ${brl(info.price)}`);
      b.innerHTML = `<img src="${esc(info.url)}" alt="" draggable="false" loading="lazy"><span>${esc(info.nome)}</span>${comPreco || p.preco != null ? `<em>${brlS(info.price)}</em>` : ''}`;
      assarImg($('img', b));
      bindDrag(b, { kind: 'pin', id: p.id });
      tray.appendChild(b);
    });
  }
  // busca pelo nome, em todos os tipos
  const busca = $('#buscaBoton');
  const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  busca.hidden = ALL_PINS.length <= 12;
  busca.addEventListener('input', () => {
    const q = semAcento(busca.value.trim());
    const letras = $('.tabs [data-tab="letras"]');
    if (!q) { $$('.tabs [role=tab]').forEach(x => x.setAttribute('aria-selected', String(x.dataset.tab === abaAtual))); return renderTray(abaAtual); }
    $$('.tabs [role=tab]').forEach(x => x.setAttribute('aria-selected', 'false'));
    tray.hidden = false; $('#letters').hidden = true;
    renderTray(null, CAT.pins.filter(p => INFO[p.id] && semAcento(p.nome).includes(q)), true);
  });
  $$('.tabs [role=tab]').forEach(t => t.addEventListener('click', () => {
    if (busca.value) busca.value = '';
    $$('.tabs [role=tab]').forEach(x => x.setAttribute('aria-selected', String(x === t)));
    const letras = t.dataset.tab === 'letras';
    tray.hidden = letras; $('#letters').hidden = !letras;
    if (letras) setTimeout(() => $('#letterInput').focus(), 50); else renderTray(t.dataset.tab);
  }));

  /* colocar e tirar */
  function drawPlaced(k, item, animate = true) {
    const { x, y, r } = geo.pos(k);
    $(`[data-key="${k}"]`, pinsG)?.remove();
    const g = el('g', { class: 'placed', 'data-key': k, transform: `translate(${x} ${y})`, role: 'button', tabindex: 0 }, pinsG);
    const inner = el('g', {}, g);
    if (item.kind === 'letter') {
      el('use', { href: '#pin-letra', x: -r * .85, y: -r * .85, width: r * 1.7, height: r * 1.7 }, inner);
      const t = el('text', { x: 0, y: r * .31, 'text-anchor': 'middle', 'font-family': 'Lilita One, sans-serif', 'font-size': r * .9, fill: INK }, inner);
      t.textContent = item.char;
    } else pinImage(item.id, r * 2, inner);
    g.setAttribute('aria-label', `${item.kind === 'letter' ? 'Letra ' + item.char : INFO[item.id].nome}: mudar de lugar ou tirar`);
    g.addEventListener('click', e => {
      e.stopPropagation();
      // o boton cobre um pedaço dos furos vizinhos: vale o furo mais perto do dedo
      const n = furoDoDedo(e);
      if (step === 1 && n != null && n !== k && !par().botons[n]) return tocarFuro(n);
      tocarPin(k);
    });
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocarPin(k); } });
    if (G && animate) G.fromTo(inner, { y: -60, scale: .4, rotation: -50 }, { y: 0, scale: 1, rotation: 0, duration: .6, ease: 'back.out(2.4)' });
  }
  function placeAt(k, item) { par().botons[k] = item; drawPlaced(k, item); update(); }
  // botons vizinhos diminuem um pouco pra não cobrir um ao outro
  function ajustarTamanhos() {
    if (!geo || !par()) return;
    const e = escalas([...Array(geo.n).keys()].map(k => ({ ...geo.pos(k), i: k })), Object.keys(par().botons).map(Number));
    $$('[data-key]', pinsG).forEach(g => { const k = +g.dataset.key, f = geo.pos(k); g.setAttribute('transform', `translate(${f.x} ${f.y}) scale(${(e[k] ?? 1).toFixed(3)})`); });
  }
  // ver de perto: aproxima os furos de um pé (0 ou 1); null mostra os dois
  let pe = null;
  function verPe(novo, animar = true) {
    pe = novo;
    $$('#verPe [data-pe]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pe === String(pe ?? ''))));
    const alvo = [0, 0, 460, svgAltura], fs = pe == null ? [] : [...Array(geo.n).keys()].map(k => geo.pos(k)).filter(f => f.lado === pe);
    if (fs.length) {
      const x0 = Math.min(...fs.map(f => f.x - f.r * 1.3)), x1 = Math.max(...fs.map(f => f.x + f.r * 1.3)), y0 = Math.min(...fs.map(f => f.y - f.r * 1.3)), y1 = Math.max(...fs.map(f => f.y + f.r * 1.3));
      const w = Math.min(460, Math.max(150, x1 - x0, (y1 - y0) * 1.05 * 460 / svgAltura)), h = w * svgAltura / 460;
      alvo.splice(0, 4, (x0 + x1 - w) / 2, (y0 + y1) / 2 - h / 2, w, h);
    }
    const de = svg.getAttribute('viewBox').split(' ').map(Number), por = t => svg.setAttribute('viewBox', alvo.map((v, i) => +(de[i] + (v - de[i]) * t).toFixed(2)).join(' '));
    svg.classList.toggle('is-perto', pe != null);
    zoomT?.kill(); zoomT = null;
    if (G && animar) { const o = { t: 0 }; zoomT = G.to(o, { t: 1, duration: .35, ease: 'power2.out', onUpdate: () => por(o.t) }); } else por(1);
  }
  $$('#verPe [data-pe]').forEach(b => b.addEventListener('click', () => verPe(b.dataset.pe === '' ? null : +b.dataset.pe)));

  // escolher o lugar: toque num furo vazio e depois num boton; toque num boton colocado pra mudar de lugar ou tirar
  function escolher(e) {
    if (escolha?.furo != null) geo?.alvo(escolha.furo)?.classList.remove('is-escolhido');
    if (escolha?.pin != null) $(`[data-key="${escolha.pin}"]`, pinsG)?.classList.remove('is-escolhido');
    escolha = e;
    const bar = $('#stageAcao');
    if (!e) { bar.hidden = true; return; }
    const furo = e.furo != null;
    (furo ? geo.alvo(e.furo) : $(`[data-key="${e.pin}"]`, pinsG))?.classList.add('is-escolhido');
    $('#stageAcaoTxt').textContent = furo ? 'Furo escolhido. Agora toque num boton da lista.' : 'Toque noutro furo pra mudar de lugar, ou:';
    $('#stageTirar').hidden = furo;
    bar.hidden = false;
    if (G) G.fromTo(bar, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: .25, ease: 'power2.out', clearProps: 'all' });
  }
  function mover(de, para) {
    const a = par().botons[de], b = par().botons[para];
    delete par().botons[de];
    $(`[data-key="${de}"]`, pinsG)?.remove();
    if (b) { par().botons[de] = b; drawPlaced(de, b); }
    par().botons[para] = a; drawPlaced(para, a); update();
  }
  function tocarPin(k) {
    if (escolha?.pin === k) return escolher(null);
    if (escolha?.pin != null) { const de = escolha.pin; escolher(null); return mover(de, k); }
    escolher(null); escolher({ pin: k });
  }
  // o celular "puxa" o clique pro elemento clicável mais perto (o boton vizinho); a posição real do dedo vem do pointerdown
  let dedo = null;
  svg.addEventListener('pointerdown', e => { dedo = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  const furoDoDedo = e => (dedo && performance.now() - dedo.t < 1500 ? nearest(dedo.x, dedo.y) : nearest(e.clientX, e.clientY));
  svg.addEventListener('click', e => {
    if (!geo?.n || step !== 1 || e.target.closest('.placed')) return;
    const k = furoDoDedo(e);
    if (k == null) return escolher(null);
    if (par().botons[k]) return tocarPin(k);
    tocarFuro(k);
  });
  function tocarFuro(k) {
    if (escolha?.pin != null) { const de = escolha.pin; escolher(null); return mover(de, k); }
    escolher(escolha?.furo === k ? null : { furo: k });
  }
  $('#stageTirar').addEventListener('click', () => { const k = escolha?.pin; escolher(null); if (k != null) removeAt(k); });
  $('#stageCancelar').addEventListener('click', () => escolher(null));

  function removeAt(k) {
    if (escolha?.pin === k) escolher(null);
    const g = $(`[data-key="${k}"]`, pinsG);
    delete par().botons[k]; update();
    if (!g) return;
    g.removeAttribute('data-key'); g.classList.replace('placed', 'leaving'); // sai da conta já, mesmo animando
    if (G) G.to(g.firstChild, { y: -40, rotation: 90, scale: 0, duration: .35, ease: 'power2.in', onComplete: () => g.remove() });
    else g.remove();
  }
  // o boton só entra no furo que a pessoa escolheu; sem furo escolhido, avisa e faz os furos vazios piscarem
  const furoEscolhido = () => (escolha?.furo != null && !par().botons[escolha.furo] ? escolha.furo : null);
  let avisoT = 0;
  function pedirFuro() {
    if (!geo.n) return toast('Este modelo ainda não tem furos marcados.');
    escolher(null);
    const livres = [...Array(geo.n).keys()].filter(k => !par().botons[k]);
    $('#stageAcaoTxt').textContent = livres.length ? 'Primeiro toque no furo da babuche onde quer o boton.' : `Os ${geo.n} furos estão ocupados! Toque num boton da babuche pra tirar ou trocar.`;
    $('#stageTirar').hidden = true;
    $('#stageAcao').hidden = false;
    if (G) G.fromTo('#stageAcao', { x: -8 }, { x: 0, duration: .4, ease: 'elastic.out(1, .3)', clearProps: 'transform' });
    clearTimeout(avisoT);
    $$('.is-aviso', svg).forEach(n => n.classList.remove('is-aviso'));
    livres.forEach(k => geo.alvo(k)?.classList.add('is-aviso'));
    avisoT = setTimeout(() => $$('.is-aviso', svg).forEach(n => n.classList.remove('is-aviso')), 2600);
    const r = $('.stage').getBoundingClientRect();
    if (r.bottom < 80 || r.top > innerHeight - 120) $('.stage').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }
  function autoPlace(item) {
    const k = furoEscolhido();
    if (k == null) return pedirFuro();
    escolher(null); placeAt(k, item);
  }

  /* arrastar (mouse e dedo) */
  const ghost = $('#ghost');
  let target = null;
  function nearest(cx, cy) {
    const m = svg.getScreenCTM(); if (!m) return null;
    const pt = svg.createSVGPoint(); let best = null, bd = 1e9, br = 20;
    for (let k = 0; k < geo.n; k++) {
      const f = geo.pos(k); pt.x = f.x; pt.y = f.y;
      const p = pt.matrixTransform(m); const d = Math.hypot(p.x - cx, p.y - cy);
      if (d < bd) { bd = d; best = k; br = f.r; }
    }
    return best != null && bd <= Math.max(24, br * 1.1 * m.a) ? best : null;
  }
  function setTarget(k) {
    if (target === k) return;
    if (target != null) geo.alvo(target)?.classList.remove('is-target');
    target = k;
    if (k != null) geo.alvo(k)?.classList.add('is-target');
    svg.classList.toggle('is-dragging', k != null || ghost.style.display === 'block');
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
      if (dragging) { ghost.style.display = 'none'; if (target != null) placeAt(target, { ...item }); setTarget(null); }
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
    const k0 = furoEscolhido();
    if (k0 == null) return pedirFuro();
    escolher(null);
    // o nome fica em ordem de leitura, no pé do furo escolhido
    const livres = [...Array(geo.n).keys()].filter(k => k === k0 || !par().botons[k]).map(k => ({ ...geo.pos(k), i: k }));
    const furos = furosDoNome(livres, k0, chars.length);
    chars.forEach((ch, i) => { if (furos[i] != null) placeAt(furos[i], { kind: 'letter', char: ch }); });
    if (chars.length > furos.length) toast('Não coube o nome inteiro nos furos livres.');
    inp.value = ''; inp.blur();
  });
  $('#clear').addEventListener('click', () => Object.keys(par().botons).forEach(k => removeAt(+k)));

  /* ================= pedido ================= */
  const LADO = ['Pé esquerdo', 'Pé direito'];
  const who = $('#who');
  let refreshSend = () => {};
  const conta = () => calcularPedido(pedido.pares, CTX);
  // o que vai em cada pé de um par, na ordem dos furos
  function porPe(p) {
    const m = MOD[p.modelo], divisa = m?.divisa ?? .5;
    const ordem = m?.foto ? ordemFuros(m.furos || [], divisa) : ORDEM_DESENHO;
    const lado = k => (m?.foto ? ladoDe(m.furos[k], divisa) : (k / 14) | 0);
    return [0, 1].map(l => ordem.filter(k => p.botons[k] && lado(k) === l).map(k => (p.botons[k].kind === 'letter' ? `letra ${p.botons[k].char}` : INFO[p.botons[k].id]?.nome)).filter(Boolean));
  }
  const nBotons = p => Object.keys(p.botons).length;

  let shown = 0;
  function update() {
    const c = conta();
    // no último passo a barra já soma a entrega
    const taxa = step === 3 ? taxaEntrega(c.total) || 0 : 0, total = c.total + taxa;
    const out = $('#total');
    if (G) {
      const o = { v: shown };
      G.to(o, { v: total, duration: .45, ease: 'power2.out', onUpdate: () => (out.textContent = brl(Math.round(o.v * 100) / 100)), onComplete: () => (out.textContent = brl(total)) });
      if (total !== shown) G.fromTo(out, { scale: 1.15, rotation: -3 }, { scale: 1, rotation: 0, duration: .5, ease: 'back.out(3)' });
    } else out.textContent = brl(total);
    shown = total;
    const n = pedido.pares.length, p = par();
    const eco = (c.economia ? ` · economia ${brlS(c.economia)}` : '') + (taxa ? ' · com entrega' : '');
    $('#detail').textContent = n > 1 ? `${n} pares${eco}` : p ? (nBotons(p) ? `${modeloAtual().nome} ${corAtual().nome.toLowerCase()} + ${nBotons(p)} ${nBotons(p) === 1 ? 'boton' : 'botons'}${eco}` : `${modeloAtual().nome} sem personalização`) : 'Nenhum par ainda';
    if (p) {
      const per = porPe(p).map(f => f.length);
      $('#stageCount').textContent = `${n > 1 ? `Par ${pedido.atual + 1} · ` : ''}${per[0] + per[1] ? `${per[0]} + ${per[1]} botons` : 'Sem botons'}`;
    }
    ajustarTamanhos(); save(); refreshSend(); syncExemplo();
  }

  /* passo 3: numeração (só deste par) */
  function renderSizes() {
    const p = par(); if (!p) return;
    const grades = (modeloAtual().grades?.length ? modeloAtual().grades : ['Infantil', 'Adulto']).filter(g => GRADES[g]);
    $('#sizeGrid').innerHTML = grades.map(g => `<p class="sizegrid__h">${g}</p><div class="sizegrid__row">${GRADES[g].map(v => { const fora = modeloAtual().esgotados?.includes(v); return `<button type="button" class="szc" aria-pressed="${p.tamanho === v}" data-v="${esc(v)}"${fora ? ' disabled' : ''}>${esc(v)}${fora ? '<small>esgotado</small>' : ''}</button>`; }).join('')}</div>`).join('')
      + `<button type="button" class="szc szc--help" aria-pressed="${p.tamanho === '?'}" data-v="?">Não sei, quero ajuda</button>`;
    $$('#sizeGrid .szc').forEach(b => b.addEventListener('click', () => {
      par().tamanho = b.dataset.v;
      renderSizes(); update();
      if (G) G.fromTo($(`#sizeGrid .szc[data-v="${b.dataset.v}"]`), { scale: .85 }, { scale: 1, duration: .35, ease: 'back.out(3)' });
    }));
  }
  const sizeTxt = v => (v === '?' ? 'não sei, quero ajuda' : v || 'não escolhido');

  /* dados da pessoa */
  const ENT = LOJA.entrega, FORA = 'Outro bairro';
  const modos = [['retirar', ENT.retirar], ['entrega', ENT.entregar]].filter(([, on]) => on).map(([v]) => v);
  if (!modos.length) modos.push('retirar');
  $$('[name=receber]', who).forEach(i => (i.closest('.opt').hidden = !modos.includes(i.value)));
  $('.pick2', who).classList.toggle('pick2--um', modos.length === 1);
  if (ENT.bairros.length) {
    who.zona.innerHTML = '<option value="">Escolha o bairro</option>' + ENT.bairros.map(b => `<option value="${esc(b.nome)}">${esc(b.nome)} · ${b.taxa ? brlS(b.taxa) : 'grátis'}</option>`).join('') + `<option value="${FORA}">${FORA} (combinar)</option>`;
    const menor = Math.min(...ENT.bairros.map(b => b.taxa));
    $('#entregaTxt').textContent = typeof ENT.gratisAcima === 'number' ? `Grátis acima de ${brlS(ENT.gratisAcima)}` : menor ? `A partir de ${brlS(menor)}` : 'Grátis em alguns bairros';
  }
  if (LOJA.pagamentos.length) {
    $('#pagarFld').hidden = false;
    $('#pagar').innerHTML = LOJA.pagamentos.map(x => `<label class="opt"><input type="radio" name="pagar" value="${esc(x)}"><span><b>${esc(x)}</b></span></label>`).join('');
  }
  const pagarCom = () => $('[name=pagar]:checked', who)?.value || '';
  const zonaAtual = () => (ENT.bairros.length ? who.zona.value : '');
  const taxaEntrega = total => frete(LOJA, who.receber.value, zonaAtual(), total);
  const syncReceber = () => {
    if (!modos.includes(who.receber.value)) who.receber.value = modos[0];
    const ent = who.receber.value === 'entrega';
    $('#zonaFld').hidden = !ent || !ENT.bairros.length;
    $('#bairroFld').hidden = !ent || (ENT.bairros.length > 0 && zonaAtual() !== FORA);
  };
  who.addEventListener('change', () => { syncReceber(); update(); });
  who.addEventListener('input', () => { save(); refreshSend(); });
  who.addEventListener('submit', e => e.preventDefault());

  /* guardar o pedido (recarregar não perde) e link do pedido montado */
  let restoring = false;
  // o site abre sempre vazio; a montagem anterior fica guardada até a pessoa continuar ou começar outra
  let guardado = null;
  const vazio = () => pedido.pares.length === 1 && !par().tamanho && (!nBotons(par()) || noExemplo());
  function save() {
    if (restoring) return;
    if (guardado && !vazio()) guardado = null;
    try { localStorage.setItem('babuche-pedido', JSON.stringify({ t: codificar(guardado || pedido, CATC), who: { nome: who.nome.value, receber: who.receber.value, bairro: who.bairro.value, obs: who.obs.value, zona: zonaAtual(), pagar: pagarCom() } })); } catch { /* modo privado */ }
  }
  function restore(ped, w) {
    if (!ped) return false;
    restoring = true;
    pedido = limpar(ped, CATC);
    if (w) { for (const f of ['nome', 'bairro', 'obs']) if (w[f]) who[f].value = w[f]; if (w.receber) who.receber.value = w.receber; if (w.zona && [...who.zona.options].some(o => o.value === w.zona)) who.zona.value = w.zona; $$('[name=pagar]', who).forEach(i => (i.checked = i.value === w.pagar)); }
    restoring = false;
    return pedido.pares.length > 0;
  }
  const shareUrl = () => `${location.origin}${location.pathname}?par=${codificar(pedido, CATC)}&foto=1#monte`;

  /* mensagem pro WhatsApp da loja */
  const WPP_NUM = numeroWpp(LOJA.whatsapp);
  function message() {
    const c = conta();
    const taxa = taxaEntrega(c.total), zona = zonaAtual();
    const lugar = zona && zona !== FORA ? zona : who.bairro.value.trim();
    const receber = who.receber.value === 'entrega' ? `Entrega${lugar ? ` em ${lugar}` : ''} (${taxa == null ? 'combinar valor' : taxa ? brl(taxa) : 'grátis'})` : 'Retirar na loja';
    const L = [LOJA.saudacao.trim() || SAUDACAO, '', `*Nome:* ${who.nome.value.trim()}`, ''];
    pedido.pares.forEach((p, i) => {
      const m = MOD[p.modelo], l = c.linhas[i], pes = porPe(p);
      L.push(`*Par ${i + 1}:* ${m?.nome} · ${p.cor} · Nº ${sizeTxt(p.tamanho)}`);
      pes.forEach((f, k) => L.push(`${LADO[k]}: ${f.length ? f.join(', ') : 'sem botons'}`));
      L.push(`Valor: ${brl(l.subtotal)} (babuche ${brl(l.babuche)}${l.botons.map(b => ` + ${b.n}x ${b.nome} ${brl(b.n * b.price)}`).join('')}${l.letras.length ? ` + ${l.letras.length}x letra ${brl(l.letras.length * l.precoLetra)}` : ''})`, '');
    });
    if (c.combos.length) { L.push('*Combos:*', ...c.combos.map(k => `• ${k.nome}${k.vezes > 1 ? ` (${k.vezes}x)` : ''}: −${brl(k.desconto)}`), ''); }
    L.push(`*Total:* ${brl(c.total + (taxa || 0))}${taxa ? ' com a entrega' : ''}${c.economia ? ` (economia de ${brl(c.economia)})` : ''}`, `*Receber:* ${receber}`);
    if (pagarCom()) L.push(`*Pagamento:* ${pagarCom()}`);
    if (who.obs.value.trim()) L.push(`*Recado:* ${who.obs.value.trim()}`);
    L.push('', `Foto do pedido montado: ${shareUrl()}`);
    return L.join('\n');
  }

  /* passo 4: o pedido (lista de pares, combos e envio) */
  // foto da montagem: fica pronta antes do toque (o celular só deixa compartilhar logo depois dele)
  const fotoBtn = $('#fotoPedido');
  let fotoFeita = { chave: '', foto: null }, fotoT = 0;
  function gerarFoto() {
    const c = conta(), chave = `${codificar(pedido, CATC)}|${c.total}`;
    if (fotoFeita.chave !== chave) {
      const titulos = pedido.pares.map((p, i) => `${pedido.pares.length > 1 ? `Par ${i + 1}: ` : ''}${MOD[p.modelo]?.nome || ''} ${p.cor.toLowerCase()}${p.tamanho && p.tamanho !== '?' ? ` · nº ${p.tamanho}` : ''}`);
      const foto = fotoDoPedido(pedido.pares, { modelos: MOD, info: INFO, titulos, rodape: `Total ${brl(c.total)}` });
      foto.catch(() => { if (fotoFeita.chave === chave) fotoFeita = { chave: '', foto: null }; });
      fotoFeita = { chave, foto };
    }
    return fotoFeita.foto;
  }
  const PODE_FOTO = (() => { try { return !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }) && matchMedia('(pointer: coarse)').matches; } catch { return false; } })();
  if (!PODE_FOTO) $('#fotoNote').textContent = 'No computador, a foto é copiada: na conversa da loja, cole com Ctrl+V.';
  // confere o que falta antes de enviar; leva a pessoa até o campo
  function conferir() {
    if (PAUSA) { toast(PAUSA); return false; }
    if (!pedido.pares.length) { toast('Monte um par pra enviar.'); return false; }
    const sem = pedido.pares.findIndex(p => !p.tamanho);
    if (sem >= 0) {
      pedido.atual = sem; trocarPar(); go(2);
      toast(pedido.pares.length > 1 ? `Escolha o número do par ${sem + 1}.` : 'Escolha o número da babuche.');
      return false;
    }
    if (who.receber.value === 'entrega' && ENT.bairros.length && !zonaAtual()) { toast('Escolha o bairro da entrega.'); who.zona.focus(); return false; }
    if (!who.nome.value.trim()) {
      toast('Escreva seu nome pra loja saber de quem é o pedido.');
      who.nome.focus();
      if (G) G.fromTo(who.nome, { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1.2, .3)' });
      return false;
    }
    return true;
  }
  fotoBtn.addEventListener('click', async () => {
    if (fotoBtn.disabled || !conferir()) return;
    const txt = fotoBtn.lastChild.textContent;
    fotoBtn.disabled = true; fotoBtn.lastChild.textContent = ' Preparando a foto…';
    try {
      if (PODE_FOTO) {
        const arq = new File([await gerarFoto()], 'minha-babuche.png', { type: 'image/png' });
        try { await navigator.share({ files: [arq], text: message() }); } catch (e) { if (e.name !== 'AbortError') throw e; }
        return;
      }
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': gerarFoto() })]);
        toast('Foto copiada! Envie o pedido e cole a foto na conversa.');
      } catch {
        const a = document.createElement('a'); a.href = URL.createObjectURL(await gerarFoto()); a.download = 'minha-babuche.png';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        toast('Foto salva. Mande ela na conversa da loja.');
      }
    } catch (e) { console.warn(e); toast('A foto não abriu. Use o botão verde: o pedido leva o link da foto.'); }
    finally { fotoBtn.disabled = false; fotoBtn.lastChild.textContent = txt; }
  });
  // miniatura do par montado, com a cor e os botons no lugar
  function miniatura(p) {
    const m = MOD[p.modelo];
    if (!m?.foto) return null;
    const s = el('svg', { viewBox: '0 0 420 270', class: 'pedido__mini', 'aria-hidden': 'true' });
    const pl = montarPalco(s, m, m.cores?.find(c => c.nome === p.cor) || m.cores?.[0]);
    const es = escalas(pl.furos, Object.keys(p.botons).map(Number));
    for (const [k, b] of Object.entries(p.botons)) {
      const f = pl.furos[k] && { ...pl.furos[k], r: pl.furos[k].r * (es[k] ?? 1) }; if (!f) continue;
      const d = f.r * 2;
      if (b.kind === 'letter') {
        el('use', { href: '#pin-letra', x: f.x - f.r * .85, y: f.y - f.r * .85, width: d * .85, height: d * .85 }, s);
        el('text', { x: f.x, y: f.y + f.r * .31, 'text-anchor': 'middle', 'font-family': 'Lilita One, sans-serif', 'font-size': f.r * .9, fill: INK }, s).textContent = b.char;
      } else if (INFO[b.id]) el('image', { href: INFO[b.id].url, x: f.x - f.r, y: f.y - f.r, width: d, height: d }, s);
    }
    return s;
  }
  let listaFeita = '';
  const sendBtn = $('#send');
  const SEND_TXT = sendBtn.lastChild.textContent;
  refreshSend = () => {
    const c = conta(), lista = $('#pedido');
    // digitar o nome não refaz a lista (só muda quando o pedido muda)
    const chave = codificar(pedido, CATC);
    if (step === 3 && chave !== listaFeita) {
    listaFeita = chave;
    lista.innerHTML = pedido.pares.map((p, i) => {
      const m = MOD[p.modelo], pes = porPe(p), cor = m?.cores?.find(x => x.nome === p.cor);
      return `<li class="pedido__par${i === pedido.atual ? ' is-atual' : ''}">
        <span class="pedido__foto"><span class="pedido__cor" style="background:${esc(cor?.hex || '#ddd')}"></span></span>
        <div class="pedido__info"><b>Par ${i + 1}: ${esc(m?.nome)} ${esc(p.cor.toLowerCase())}</b>
          <small>${p.tamanho ? `Nº ${esc(sizeTxt(p.tamanho))}` : '<em>Falta o número</em>'} · ${pes[0].length + pes[1].length ? esc(`${pes[0].length} + ${pes[1].length} botons`) : 'sem botons'}</small></div>
        <b class="pedido__valor">${brl(c.linhas[i].subtotal)}</b>
        <div class="pedido__acoes">
          <button type="button" data-editar="${i}">Editar</button>
          <button type="button" data-repetir="${i}">Repetir</button>
          <button type="button" data-remover="${i}" aria-label="Remover par ${i + 1}">Remover</button>
        </div></li>`;
    }).join('') || '<li class="pedido__vazio">Nenhum par no pedido.</li>';
    $$('[data-editar]', lista).forEach(b => b.addEventListener('click', () => { pedido.atual = +b.dataset.editar; trocarPar(); go(0); }));
    $$('[data-repetir]', lista).forEach(b => b.addEventListener('click', () => { const o = pedido.pares[+b.dataset.repetir]; pedido.pares.push({ ...structuredClone(o), tamanho: '' }); pedido.atual = pedido.pares.length - 1; trocarPar(); go(2); }));
    $$('[data-remover]', lista).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.remover;
      pedido.pares.splice(i, 1);
      // continua no mesmo par: se saiu um par antes dele, o índice anda uma casa
      if (i < pedido.atual || pedido.atual >= pedido.pares.length) pedido.atual--;
      pedido.atual = Math.max(0, pedido.atual);
      if (pedido.pares.length) trocarPar();
      else { pinsG.innerHTML = ''; alvosG.innerHTML = ''; update(); } // sem pares: o palco fica sem botons
    }));
    $$('.pedido__foto', lista).forEach((n, i) => { const s = miniatura(pedido.pares[i]); if (s) n.replaceChildren(s); });
    }
    $('#combosAplicados').innerHTML = c.combos.length
      ? c.combos.map(k => `<p class="combo"><span>${esc(k.nome)}${k.vezes > 1 ? ` (${k.vezes}x)` : ''}</span><b>−${brl(k.desconto)}</b></p>`).join('') + `<p class="combo combo--eco">Você economizou ${brl(c.economia)}</p>`
      : '';
    const vazio = !pedido.pares.length;
    $('#quaseCombo').innerHTML = faltaPraCombo(pedido.pares, CTX).slice(0, 2).map(q => `<p>${q.combo.tipo === 'pares' ? 'Falta só 1 par' : 'Falta só 1 boton'} pra ativar: <b>${esc(descreverCombo(q.combo, MODELOS))}</b></p>`).join('');
    const taxa = taxaEntrega(c.total), ent = who.receber.value === 'entrega';
    $('#recap').hidden = vazio;
    $('#recap').innerHTML = `<dl><div><dt>${pedido.pares.length === 1 ? '1 par' : `${pedido.pares.length} pares`}</dt><dd>${brl(c.subtotal)}</dd></div>${c.economia ? `<div><dt>Combos</dt><dd>−${brl(c.economia)}</dd></div>` : ''}<div><dt>${ent ? 'Entrega' : 'Retirada'}</dt><dd>${!ent ? 'Grátis, na loja' : taxa == null ? (ENT.bairros.length && !zonaAtual() ? 'Escolha o bairro' : 'A combinar') : taxa ? brl(taxa) : 'Grátis'}</dd></div></dl><p class="recap__total"><span>Total${ent && taxa == null ? ' sem a entrega' : ''}</span><b>${brl(c.total + (taxa || 0))}</b></p>`;
    sendBtn.setAttribute('aria-disabled', String(vazio));
    fotoBtn.hidden = vazio;
    sendBtn.lastChild.textContent = vazio ? ' Monte um par pra enviar' : SEND_TXT;
    const msg = message();
    if (WPP_NUM) {
      sendBtn.href = `https://wa.me/${WPP_NUM}?text=${encodeURIComponent(msg)}`;
      $('#sendNote').textContent = 'O pedido vai pronto, com o link da foto. No WhatsApp, é só tocar em enviar.';
    } else {
      sendBtn.href = LINKS.wpp;
      $('#sendNote').textContent = 'Ao tocar, o pedido é copiado com o link da foto. Na conversa da loja, é só colar e enviar.';
    }
    sendBtn._msg = msg;
    clearTimeout(fotoT);
    if (step === 3 && !vazio) fotoT = setTimeout(() => gerarFoto().catch(() => {}), 400);
  };
  sendBtn.addEventListener('click', e => {
    if (!conferir()) { e.preventDefault(); return; }
    if (WPP_NUM) toast('Abrindo o WhatsApp da loja…');
    else navigator.clipboard?.writeText(sendBtn._msg).then(() => toast('Pedido copiado! Cole na conversa e envie.'), () => {});
  });
  $('#outroPar').addEventListener('click', () => {
    const base = par() || { modelo: MODELOS[0].id, cor: MODELOS[0].cores?.[0]?.nome ?? '' };
    pedido.pares.push(novoPar(base.modelo, base.cor));
    pedido.atual = pedido.pares.length - 1;
    trocarPar(); go(0);
    toast(`Par ${pedido.pares.length}: escolha o modelo e a cor.`);
  });
  // mostra no palco o par atual
  function trocarPar() { montar(); renderModelos(); renderSwatches(); renderSizes(); paintBabu(); update(); }

  /* passo a passo */
  const wiz = $('#wiz'), stepsEl = $$('.wiz__step', wiz), stepBtns = $$('.wiz__steps [data-go]', wiz);

  function go(n, scroll = true) {
    step = Math.max(0, Math.min(3, n));
    // voltar pra montar sem nenhum par no pedido começa um par novo
    if (step < 3 && !pedido.pares.length) { pedido.pares.push(novoPar(MODELOS[0].id, MODELOS[0].cores?.[0]?.nome ?? '')); pedido.atual = 0; trocarPar(); }
    stepsEl.forEach((s, k) => (s.hidden = k !== step));
    stepBtns.forEach((b, k) => { b.toggleAttribute('aria-current', k === step); if (k === step) b.setAttribute('aria-current', 'step'); b.classList.toggle('is-done', k < step); });
    $('#wizBack').hidden = step === 0;
    $('#wizNext').hidden = step === 3;
    $('#wizNext').textContent = 'Próximo';
    wiz.classList.toggle('is-last', step === 3);
    $('.builder__grid').classList.toggle('on-pins', step === 1);
    if (step !== 1 && escolha) escolher(null);
    $('#verPe').hidden = step !== 1 || !geo?.n;
    if (step !== 1 && pe != null) verPe(null);
    update();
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

  /* exemplo: só quando a pessoa pede, e só num par sem botons */
  const exemploBtn = $('#verExemplo');
  // 3 em cada pé, como a maioria pede (a ordem dos furos já alterna os pés)
  function botonsExemplo(m) {
    const ordem = m.foto ? ordemFuros(m.furos || [], m.divisa ?? .5) : ORDEM_DESENHO, b = {};
    [pick('3d'), pick('3d'), pick('emb', 0), pick('emb', 7), pick('emb', 2), '#M'].forEach((v, j) => {
      const item = v === '#M' ? { kind: 'letter', char: 'M' } : INFO[v] && { kind: 'pin', id: v };
      if (item && ordem[j] != null) b[ordem[j]] = item;
    });
    return b;
  }
  const igual = (a, b) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => a[k].id === b[k]?.id && a[k].char === b[k]?.char);
  let exemplo = null; // { par, botons } do exemplo que está na babuche
  const noExemplo = () => !!exemplo && exemplo.par === par() && exemplo.botons === JSON.stringify(par().botons);
  function syncExemplo() {
    const p = par(), ver = !!p && step === 0 && !!geo?.n && (!nBotons(p) || noExemplo());
    exemploBtn.hidden = !ver;
    $('#continuar').hidden = !guardado || step !== 0;
    if (ver) exemploBtn.textContent = noExemplo() ? 'Voltar pra babuche lisa' : 'Ver um exemplo com botons';
  }
  $('#continuar').addEventListener('click', () => { if (!guardado) return; pedido = guardado; guardado = null; exemplo = null; trocarPar(); });
  exemploBtn.addEventListener('click', () => {
    if (noExemplo()) { exemplo = null; par().botons = {}; montar(); update(); return; }
    for (const [k, item] of Object.entries(botonsExemplo(modeloAtual()))) { par().botons[k] = item; drawPlaced(+k, item); }
    exemplo = { par: par(), botons: JSON.stringify(par().botons) };
    update();
  });

  /* começo: pedido do link > babuche lisa */
  if (TABS.length) renderTray(TABS[0]);
  let started = false;
  const fromLink = new URLSearchParams(location.search).get('par');
  if (fromLink) {
    started = restore(decodificar(fromLink, CATC));
    if (started) $('#shared').hidden = false; else console.warn('Link do pedido inválido');
  }
  if (!started) {
    try {
      const s = JSON.parse(localStorage.getItem('babuche-pedido') || 'null');
      if (s) started = restore(decodificar(s.t, CATC), s.who);
      else {
        // par guardado no formato antigo (um par só)
        const v1 = JSON.parse(localStorage.getItem('babuche-par') || 'null');
        if (v1) started = restore(decodificar(btoa(unescape(encodeURIComponent(JSON.stringify(v1)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), CATC), v1.who);
      }
    } catch { /* nada guardado */ }
    // o exemplo não é escolha da pessoa: se foi ele que ficou guardado, o par reabre liso
    if (started) pedido.pares.forEach(p => { if (!p.tamanho && MOD[p.modelo] && igual(p.botons, botonsExemplo(MOD[p.modelo]))) p.botons = {}; });
    if (started && pedido.pares.some(p => p.tamanho || nBotons(p))) guardado = pedido;
    started = false;
  }
  if (!started) {
    const m = MODELOS[0];
    pedido = { pares: [novoPar(m.id, m.cores?.[0]?.nome ?? '')], atual: 0 };
  }
  trocarPar();
  syncReceber(); refreshSend(); go(0, false);
  // link que vai na mensagem: abre direto na foto da montagem
  if (started && fromLink && new URLSearchParams(location.search).has('foto')) {
    const d = $('#verPedido');
    $('#verFechar').addEventListener('click', () => d.close());
    d.showModal();
    gerarFoto().then(b => { $('#verFoto').src = URL.createObjectURL(b); $('#verMsg').hidden = true; }, () => { $('#verMsg').textContent = 'A foto não carregou. Feche pra ver o pedido no montador.'; });
  }
  $('#sharedX').addEventListener('click', () => { $('#shared').hidden = true; history.replaceState(null, '', location.pathname + '#monte'); });

  /* kits prontos da loja: põem modelo, cor e botons no par que está aberto */
  const KITS = LOJA.kits.filter(k => k.ativo).map(k => ({ nome: k.nome, par: parDoKit(k, MODELOS, INFO) })).filter(k => k.par);
  if (KITS.length) {
    $('#kits').hidden = false;
    $('#kits .kits').innerHTML = KITS.map((k, i) => `<li><button type="button" data-kit="${i}"><span class="kits__foto"></span><b>${esc(k.nome)}</b><span class="modelo__preco">${brlS(calcularPedido([k.par], { ...CTX, combos: [] }).total)}</span></button></li>`).join('');
    $$('#kits [data-kit]').forEach((b, i) => {
      const s = miniatura(KITS[i].par); if (s) $('.kits__foto', b).append(s);
      b.addEventListener('click', () => {
        const p = par(), k = KITS[i].par;
        if (nBotons(p) && !noExemplo() && !KITS.some(x => igual(p.botons, x.par.botons)) && !confirm('Trocar os botons deste par pelos do kit?')) return;
        const cabe = (MOD[k.modelo].grades || []).some(g => GRADES[g]?.includes(p.tamanho)) && !MOD[k.modelo].esgotados?.includes(p.tamanho);
        Object.assign(p, { modelo: k.modelo, cor: k.cor, botons: structuredClone(k.botons), tamanho: p.tamanho === '?' || cabe ? p.tamanho : '' });
        trocarPar();
        toast(`${KITS[i].nome} na babuche! Mude o que quiser.`);
        const r = $('.stage').getBoundingClientRect();
        if (r.top < 60) scrollTo({ top: r.top + scrollY - 90, behavior: reduce ? 'auto' : 'smooth' });
      });
    });
  }

  /* avaliações de clientes */
  const AVAS = LOJA.avaliacoes.filter(a => a.ativo);
  if (AVAS.length) {
    $('#avaliacoes').hidden = false;
    $('#avaliacoes .avas__list').innerHTML = AVAS.map(a => `<li>${a.foto ? `<img src="${esc(fotoUrl(a.foto))}" alt="Foto enviada por ${esc(a.nome)}" loading="lazy" decoding="async">` : ''}<blockquote>${esc(a.texto)}</blockquote><b>${esc(a.nome)}</b></li>`).join('');
  }

  /* preços em todo o site */
  $$('[data-preco]').forEach(n => { const v = n.dataset.preco === 'babuche' ? Math.min(...MODELOS.map(precoMin)) : PRECOS[n.dataset.preco]; if (v != null && isFinite(v)) n.textContent = brlS(v); });
  // tabela de preços: um cartão por modelo e as promoções ligadas no painel
  const TONS = ['var(--pink-l)', 'var(--sky-l)', 'var(--butter)', '#FFC2C8', '#CDEFD9'];
  if (CAT.modelos?.length) {
    const box = $('#precoModelos');
    box.style.setProperty('--n', Math.min(4, MODELOS.length));
    box.innerHTML = MODELOS.map((m, k) => {
      const gr = m.grades || [];
      const quem = gr.includes('Infantil') && gr.includes('Adulto') ? 'Adulto e infantil' : gr.includes('Infantil') ? 'Só infantil' : 'Adulto';
      const inf = typeof m.precoInfantil === 'number' && m.precoInfantil !== m.preco && gr.includes('Infantil') ? ` · infantil ${brlS(m.precoInfantil)}` : '';
      return `<li class="ptag ptag--modelo" style="--c: ${TONS[k % TONS.length]}"><span class="ptag__icon">${m.mini || m.foto ? `<img src="${esc(fotoUrl(m.mini || m.foto))}" alt="" loading="lazy">` : ''}</span><span class="ptag__name">${esc(m.nome)}</span><span class="ptag__price">${brlS(m.preco)}</span><span class="ptag__desc">${quem}${inf}, ${(m.cores || []).length} cores</span></li>`;
    }).join('');
  }
  if (CAT.combos?.length) {
    $('#promos').hidden = false;
    $('#promos .promos__list').innerHTML = CAT.combos.map(c => { const f = descreverCombo(c, MODELOS); return `<li class="promo"><b>${esc(f)}</b>${c.nome && !c.nome.includes(String(c.preco)) ? `<small>${esc(c.nome)}</small>` : ''}</li>`; }).join('');
  }
  $$('[data-icon]').forEach(n => { const id = pick(n.dataset.icon); if (id) { n.innerHTML = `<img src="${esc(INFO[id].url)}" alt="">`; assarImg(n.firstChild); } });
  update();

  /* ================= Cartela de adesivos (vitrine do painel) ================= */
  const sheetList = $('.stickers');
  if (sheetList && CAT.posts?.length) {
    const usados = LOJA.temas.filter(t => CAT.posts.some(p => p.tags?.includes(t.id)));
    $('.filters').innerHTML = [{ id: 'all', nome: 'Todas' }, ...usados].map((t, k) => `<button type="button" class="fchip" aria-pressed="${k === 0}" data-f="${esc(t.id)}">${esc(t.nome)}</button>`).join('');
    $('.filters').hidden = !usados.length;
    const quero = p => `Oi! Quero uma babuche igual à da vitrine do site: ${p.titulo}${p.preco != null ? ` (${brlS(p.preco)})` : ''}`;
    sheetList.innerHTML = CAT.posts.map((p, i) => `<li class="stk" data-tags="${esc((p.tags || []).join(' '))}"><a href="${esc(/^https?:/i.test(p.link || '') ? p.link : LINKS.insta)}" target="_blank" rel="noopener"><span class="stk__img"><img src="${esc(fotoUrl(p.foto))}" alt="${esc(p.alt || p.titulo)}" loading="lazy" decoding="async"></span><span class="stk__name">${esc(p.titulo)}</span></a><div class="stk__compra">${p.preco != null ? `<b>${brlS(p.preco)}</b>` : ''}<button type="button" class="btn btn--green stk__quero" data-quero="${i}" aria-label="Quero igual: ${esc(p.titulo)}">Quero igual</button></div></li>`).join('');
    $$('[data-quero]', sheetList).forEach(b => b.addEventListener('click', () => {
      const t = quero(CAT.posts[+b.dataset.quero]);
      if (!WPP_NUM) navigator.clipboard?.writeText(t).then(() => toast('Mensagem copiada! Cole na conversa da loja.'), () => {});
      window.open(linkWpp(LOJA, t), '_blank', 'noopener');
    }));
  }
  const stks = $$('.stk');
  $$('.fchip').forEach(c => { if (c.dataset.f !== 'all' && !stks.some(s => s.dataset.tags.split(' ').includes(c.dataset.f))) c.hidden = true; });
  // no celular a vitrine começa com 4 fotos; "ver mais" ou um tema abre todas
  const maisBtn = $('#maisVitrine');
  if (sheetList && stks.length > 4) { sheetList.classList.add('is-curta'); maisBtn.hidden = false; }
  const abrirVitrine = () => { if (!sheetList?.classList.contains('is-curta')) return; sheetList.classList.remove('is-curta'); maisBtn.hidden = true; window.ScrollTrigger?.refresh(); };
  maisBtn?.addEventListener('click', () => { abrirVitrine(); stks[4]?.querySelector('a')?.focus({ preventScroll: true }); });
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
    abrirVitrine();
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
  if (!G) {
    unwait();
    return;
  }
  G.registerPlugin(ScrollTrigger);

  // entrada: a Babu cai e amassa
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
    .from('.bubble', { scale: 0, rotation: -20, duration: .5, ease: 'back.out(3)' }, 1.9)
    .from('.price-sticker', { scale: 0, rotation: -90, duration: .6, ease: 'back.out(2.5)' }, 1.6)
    .from('.spark', { scale: 0, duration: .5, stagger: .1, ease: 'back.out(3)' }, 1.4)
    .from('.cloud', { x: i => (i % 2 ? 120 : -120), opacity: 0, duration: 1.2, stagger: .1 }, 0);

  // vida própria: respira, pisca, nuvens e brilhos
  // animação que não para só roda enquanto a parte dela está na tela
  const celular = matchMedia('(pointer: coarse)').matches;
  const lacos = new Map();
  const olho = new IntersectionObserver(es => es.forEach(e => lacos.get(e.target).forEach(t => t.paused(!e.isIntersecting))));
  function laco(parte, alvo, vars) {
    const onde = $(parte); if (!onde) return;
    const t = G.to(alvo, { yoyo: true, repeat: -1, ease: 'sine.inOut', ...vars });
    if (!lacos.has(onde)) lacos.set(onde, []);
    lacos.get(onde).push(t); olho.observe(onde);
  }
  // respirar redesenha a foto inteira a cada quadro: fica só no computador
  if (!celular) laco('.hero', '.babu__body', { scaleY: 1.025, duration: 1.4, delay: 2.2 });
  const blink = () => { G.to('.babu__eyes', { scaleY: .1, duration: .07, yoyo: true, repeat: 1, ease: 'power1.inOut' }); G.delayedCall(G.utils.random(2, 4.5), blink); };
  if ($('.babu__eyes')) G.delayedCall(2.6, blink);
  laco('.hero', '.bubble', { y: -8, duration: 1.1, delay: 2.4 });
  $$('.cloud').forEach((c, k) => laco('.hero', c, { x: k % 2 ? -40 : 40, duration: 6 + k * 2 }));
  $$('.spark').forEach((s, k) => laco('.hero', s, { rotation: 180, scale: 1.2, duration: 1.6 + k * .4 }));
  laco('.hero', '.price-sticker', { rotation: 18, duration: 1.8, delay: 2.4 });

  // olhos seguem o mouse
  if ($('.babu__eyes') && matchMedia('(pointer: fine)').matches) {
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
  if ($('#vitrine')) pop('.stk', '.stickers', { y: 40, scale: .5, rotation: () => G.utils.random(-18, 18), ease: 'back.out(2)', duration: .7, stagger: .07 });
  if ($('#vitrine')) pop('.filters .fchip', '.filters', { y: 20, stagger: .05 });
  if ($('.gift')) pop('.giftbox', '.gift');
  if ($('.gift')) G.from('.giftbox__bow', { scale: 0, rotation: -40, duration: .8, ease: 'elastic.out(1, .4)', scrollTrigger: { trigger: '.gift', start: 'top 70%' } });
  if ($('.gift')) pop('.gift__text > *', '.gift__text');
  $$('.tags').forEach(t => pop($$('.ptag', t), t, { y: -60, rotation: () => G.utils.random(-25, 25), ease: 'elastic.out(1, .5)', duration: 1.2, stagger: .1 }));
  if (!$('#promos').hidden) pop('.promo', '.promos', { y: 30, stagger: .1 });
  if ($('#festas')) pop('.party__text > *', '.party__text');
  if ($('#festas')) G.from('.balloon', { y: 200, opacity: 0, duration: 1.4, stagger: .15, ease: 'power2.out', scrollTrigger: { trigger: '.party__art', start: 'top 85%' } });
  if (!celular) $$('.balloon').forEach((b, k) => laco('#festas', b, { rotation: k % 2 ? 5 : -5, y: -8, duration: 2 + k * .3 }));
  if ($('#festas')) G.from('#bunting .flag', { scaleY: 0, transformOrigin: '50% 0%', duration: .6, stagger: .03, ease: 'back.out(3)', scrollTrigger: { trigger: '.party', start: 'top 75%' } });
  if (!celular) $$('#bunting .flag').forEach((f, k) => laco('#festas', f, { rotation: k % 2 ? 6 : -6, transformOrigin: '50% 0%', duration: 1.2 + (k % 4) * .2, delay: k * .05 }));
  pop('.visit__text > *', '.visit__text');
  G.from('.shop svg', { y: 80, scale: .7, opacity: 0, duration: 1, ease: 'back.out(1.7)', scrollTrigger: { trigger: '.shop', start: 'top 85%' } });
  G.from('.awning', { scaleY: 0, transformOrigin: '50% 0%', duration: .7, ease: 'back.out(3)', scrollTrigger: { trigger: '.shop', start: 'top 70%' } });
})();
