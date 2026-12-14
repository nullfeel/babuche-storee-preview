import { loadCatalog, fotoUrl, precoDe, TIPOS } from './store.js';
import { calcularPedido, GRADES, definirGrades, descreverCombo, faltaPraCombo } from './preco.js';
import { completarLoja, frete, TEXTOS, linkInsta, linkMapa, linkWpp, numeroWpp, PALETAS, SAUDACAO } from './loja.js';
import { novoPar, codificar, decodificar, limpar, listaDe, comLista } from './carrinho.js';
import { montarPalco } from './palco-foto.js';
import { fotoDe, itensCatalogo, marcasDe, maxBotons } from './catalogo.js';
import { assarBoton, botonPronto, FOLGA, assarTinta, tintaPronta } from './assar.js';
import { kitsDoSite, filtrarBotons, contarExtras, novosExtras, paresDeVerdade } from './avulsos.js';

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
  // kits de botons prontos (ajustes.loja.kitsBotons): só os ativos e completos
  const KITS = kitsDoSite(LOJA), KIT = Object.fromEntries(KITS.map(k => [k.id, k]));
  const CTX = { modelos: MOD, pins: Object.fromEntries(Object.entries(INFO).map(([id, p]) => [id, { nome: p.nome, tipo: p.tipo, price: p.price }])), precoLetra: PLETRA, combos: CAT.combos || [], kits: Object.fromEntries(KITS.map(k => [k.id, { nome: k.nome, qtd: k.qtd, preco: k.preco }])) };
  const CATC = { modelos: MODELOS, pins: INFO, kits: KIT };
  let pedido = { pares: [], atual: 0, extras: novosExtras() };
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
  // a pessoa escolhe modelo, cor, botons e número; a loja monta do jeito dela e manda a foto pra aprovar
  let step = 0; // passo aberto do montador
  const stageImg = $('#stageFoto');

  // foto da cor: a própria; sem ela, a do modelo pintada na cor (ou como está, avisando que a cor é aproximada)
  function mostrarFoto(img, m, c) {
    const f = fotoDe(m, c || {}), src = fotoUrl(f.src), vez = (img._vez = (img._vez || 0) + 1);
    if (!src) { img.removeAttribute('src'); return f; }
    if (!f.tingir) { img.src = src; return f; }
    const pronta = tintaPronta(src, c.hex);
    if (pronta) { img.src = pronta; return f; }
    assarTinta(src, c.hex).then(u => { if (img._vez === vez) img.src = u; }, () => { if (img._vez === vez) img.src = src; });
    return f;
  }

  function montar() { paintPair(); renderEscolhidos(); }

  function paintPair() {
    const m = modeloAtual(), c = corAtual();
    const f = mostrarFoto(stageImg, m, c);
    stageImg.alt = `Babuche ${m.nome} ${c.nome}`;
    $('#stageAprox').hidden = f.real;
    $('#stageBadge').textContent = `${m.nome} · ${c.nome}`;
  }

  /* passo 1: modelo e cor */
  const precoMin = m => Math.min(m.preco, typeof m.precoInfantil === 'number' ? m.precoInfantil : m.preco);
  const capa = m => { const c = (m.cores || []).find(x => x.foto); return m.mini || (c ? c.foto : m.foto); };
  function renderModelos() {
    const box = $('#modelos');
    box.hidden = MODELOS.length < 2;
    box.innerHTML = MODELOS.map(m => `<button type="button" class="modelo" data-modelo="${esc(m.id)}" aria-pressed="${m.id === modeloAtual().id}">${capa(m) ? `<img src="${esc(fotoUrl(capa(m)))}" alt="" loading="lazy">` : ''}<b>${esc(m.nome)}</b>${m.marca ? `<small class="modelo__marca">${esc(m.marca)}</small>` : ''}<span class="modelo__preco">${precoMin(m) < m.preco ? '<small>desde</small> ' : ''}${brlS(precoMin(m))}</span></button>`).join('');
    $$('[data-modelo]', box).forEach(b => b.addEventListener('click', () => trocarModelo(b.dataset.modelo)));
  }
  function renderSwatches() {
    const sw = $('#swatches'), m = modeloAtual(), atual = corAtual();
    sw.innerHTML = (m.cores || []).map(c => `<button type="button" class="swatch" aria-pressed="${c.nome === atual.nome}"><i style="background:${esc(c.hex)}">${c.foto ? `<img src="${esc(fotoUrl(c.foto))}" alt="" loading="lazy">` : ''}</i><span>${esc(c.nome)}</span></button>`).join('');
    $$('.swatch', sw).forEach((b, k) => b.addEventListener('click', () => {
      par().cor = m.cores[k].nome;
      $$('.swatch', sw).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      paintPair(); paintBabu(); update();
      if (G) G.fromTo(stageImg, { y: 0 }, { y: -14, duration: .16, yoyo: true, repeat: 1, ease: 'power2.out' });
    }));
  }
  // troca o modelo do par: os botons ficam; o que passar do limite do modelo novo sai
  function trocarModelo(id, cor) {
    const p = par(), novo = MOD[id];
    if (!novo) return;
    const l = listaDe(p.botons), max = maxBotons(novo);
    p.modelo = novo.id;
    if (cor && novo.cores?.some(c => c.nome === cor)) p.cor = cor;
    else if (!novo.cores?.some(c => c.nome === p.cor)) p.cor = novo.cores?.[0]?.nome ?? '';
    if (l.length > max) { p.botons = comLista(l.slice(0, max)); toast(`Neste modelo cabem até ${max} botons; os últimos saíram.`); }
    if (p.tamanho && p.tamanho !== '?' && (novo.esgotados?.includes(p.tamanho) || !(novo.grades || []).some(g => GRADES[g]?.includes(p.tamanho)))) p.tamanho = '';
    montar(); renderModelos(); renderSwatches(); renderSizes(); paintBabu(); update();
  }

  /* passo 2: botons (toque põe, tocar de novo põe mais um igual) */
  const tray = $('#tray');
  const tabsEl = $('#tabs');
  tabsEl.style.gridTemplateColumns = `repeat(${TABS.length + 1}, minmax(0, 1fr))`;
  tabsEl.innerHTML = TABS.map((t, k) => `<button type="button" role="tab" aria-selected="${k === 0}" data-tab="${t}">${t === 'ouro' ? 'Dourado' : t === 'emb' ? 'Borracha' : TIPOS[t].label}<b>${brlS(PRECOS[t])}</b></button>`).join('')
    + `<button type="button" role="tab" aria-selected="false" data-tab="letras">Letras<b>${brlS(PLETRA)}</b></button>`;
  let abaAtual = TABS[0];
  const lista = () => listaDe(par()?.botons);
  const quantos = id => lista().filter(b => b.kind === 'pin' && b.id === id).length;
  function marcarTray() {
    $$('.pinbtn', tray).forEach(b => {
      const n = quantos(b.dataset.pin), i = $('.pinbtn__n', b);
      b.classList.toggle('is-on', n > 0);
      i.textContent = n > 1 ? `${n}×` : '✓';
      i.hidden = !n;
    });
  }
  function renderTray(tab, itens = PINS[tab] || [], comPreco = false) {
    if (tab) abaAtual = tab;
    tray.innerHTML = '';
    tray.scrollTop = 0;
    if (!itens.length) tray.innerHTML = '<p class="tray__vazio">Nenhum boton com esse nome. Tente outra palavra.</p>';
    itens.forEach(p => {
      const info = INFO[p.id];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pinbtn'; b.dataset.pin = p.id;
      b.setAttribute('aria-label', `Escolher ${info.nome}, ${TIPOS[p.tipo].curto}, ${brl(info.price)}`);
      b.innerHTML = `<img src="${esc(info.url)}" alt="" draggable="false" loading="lazy"><span>${esc(info.nome)}</span>${comPreco || p.preco != null ? `<em>${brlS(info.price)}</em>` : ''}<i class="pinbtn__n" hidden></i>`;
      b.addEventListener('click', () => { if (por({ kind: 'pin', id: p.id }) && G) G.fromTo(b, { scale: .9 }, { scale: 1, duration: .35, ease: 'back.out(3)' }); });
      tray.appendChild(b);
    });
    marcarTray();
  }
  // busca pelo nome, em todos os tipos
  const busca = $('#buscaBoton');
  const semAcento = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  busca.hidden = ALL_PINS.length <= 12;
  busca.addEventListener('input', () => {
    const q = semAcento(busca.value.trim());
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

  // põe no fim da lista, até o limite do modelo
  function por(item) {
    const l = lista(), max = maxBotons(modeloAtual());
    if (l.length >= max) { toast(`Neste modelo cabem até ${max} botons. Toque no × de um pra trocar.`); return false; }
    par().botons = comLista([...l, item]);
    renderEscolhidos(true); update();
    return true;
  }
  function tirar(k) { const l = lista(); l.splice(k, 1); par().botons = comLista(l); renderEscolhidos(); update(); }
  const nomeDe = b => (b.kind === 'letter' ? `Letra ${b.char}` : INFO[b.id]?.nome || '');
  function renderEscolhidos(novo = false) {
    const ul = $('#escolhidos'), l = lista();
    ul.innerHTML = l.map((b, k) => `<li class="esc${b.kind === 'letter' ? ' esc--letra' : ''}">${b.kind === 'letter' ? `<i aria-hidden="true">${esc(b.char)}</i>` : `<img src="${esc(INFO[b.id]?.url)}" alt="">`}<span>${esc(nomeDe(b))}</span><button type="button" data-tirar="${k}" aria-label="Tirar ${esc(nomeDe(b))}">×</button></li>`).join('');
    $$('[data-tirar]', ul).forEach(b => b.addEventListener('click', () => tirar(+b.dataset.tirar)));
    if (novo && G && ul.lastElementChild) G.fromTo(ul.lastElementChild, { scale: 0, rotation: -30 }, { scale: 1, rotation: 0, duration: .45, ease: 'back.out(2.6)' });
    marcarTray();
  }

  /* letras */
  $('#letters').addEventListener('submit', e => {
    e.preventDefault();
    const inp = $('#letterInput');
    const chars = inp.value.toUpperCase().replace(/[^A-ZÀ-Ú0-9]/g, '').split('');
    if (!chars.length) { inp.focus(); toast('Escreva a inicial ou o nome.'); return; }
    const cabe = maxBotons(modeloAtual()) - lista().length;
    if (cabe <= 0) { toast(`Neste modelo cabem até ${maxBotons(modeloAtual())} botons. Toque no × de um pra trocar.`); return; }
    par().botons = comLista([...lista(), ...chars.slice(0, cabe).map(ch => ({ kind: 'letter', char: ch }))]);
    renderEscolhidos(true); update();
    if (chars.length > cabe) toast('Não coube o nome inteiro neste modelo.');
    inp.value = ''; inp.blur();
  });
  $('#clear').addEventListener('click', () => { par().botons = {}; renderEscolhidos(); update(); });

  /* ================= pedido ================= */
  const who = $('#who');
  let refreshSend = () => {};
  // pares que entram na conta: os de verdade; com o pedido ainda vazio, o par sendo montado (mostra o preço da babuche)
  const contam = (o = pedido) => { const r = paresDeVerdade(o.pares); return r.length || contarExtras(o.extras) ? r : o.pares; };
  const temAlgo = (o = pedido) => paresDeVerdade(o.pares).length + contarExtras(o.extras) > 0;
  const conta = (o = pedido) => calcularPedido(contam(o), CTX, o.extras);
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  // "1 par · 3 botons · 1 kit" (sem os zeros)
  function rotulo(o = pedido, nomeAvulsos = 'botons') {
    const n = paresDeVerdade(o.pares).length, b = contarExtras({ botons: o.extras?.botons }), k = contarExtras({ kits: o.extras?.kits });
    return [n && plural(n, 'par', 'pares'), b && plural(b, nomeAvulsos === 'botons' ? 'boton' : 'boton avulso', nomeAvulsos), k && plural(k, 'kit', 'kits')].filter(Boolean).join(' · ');
  }
  // seção Botons e barra do pedido (preenchidas mais abaixo)
  let syncBotons = () => {};
  // botons do par juntando os iguais: "2x Stitch, Hello Kitty, letras ANA"
  function resumo(p) {
    const l = listaDe(p.botons), cont = new Map();
    l.filter(b => b.kind === 'pin' && INFO[b.id]).forEach(b => cont.set(b.id, (cont.get(b.id) || 0) + 1));
    const letras = l.filter(b => b.kind === 'letter').map(b => b.char).join('');
    return [...[...cont].map(([id, n]) => `${n > 1 ? `${n}x ` : ''}${INFO[id].nome}`), ...(letras ? [`${letras.length > 1 ? 'letras' : 'letra'} ${letras}`] : [])];
  }
  const nBotons = p => Object.keys(p.botons).length;

  let shown = 0;
  function update() {
    soltarGuardado();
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
    const n = pedido.pares.length, p = par(), reais = paresDeVerdade(pedido.pares).length;
    const eco = (c.economia ? ` · economia ${brlS(c.economia)}` : '') + (taxa ? ' · com entrega' : '');
    // mais de um tipo de item (ou editando um par em branco com outro par de verdade): o rótulo do que o total soma
    const varios = reais > 1 || (reais && (contarExtras(pedido.extras) || !paresDeVerdade([p || {}]).length)) || (!reais && contarExtras(pedido.extras));
    $('#detail').textContent = varios ? rotulo(pedido, 'botons avulsos') + eco : p ? (nBotons(p) ? `${modeloAtual().nome} ${corAtual().nome.toLowerCase()} + ${nBotons(p)} ${nBotons(p) === 1 ? 'boton' : 'botons'}${eco}` : `${modeloAtual().nome} sem personalização`) : 'Nenhum par ainda';
    if (p) $('#stageCount').textContent = `${n > 1 ? `Par ${pedido.atual + 1} · ` : ''}${nBotons(p)} de ${maxBotons(modeloAtual())} botons`;
    $('#escolhidos').hidden = !p || !nBotons(p);
    save(); refreshSend(); syncContinuar(); syncBotons();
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
  // volta a montagem guardada para o pedido ativo
  function retomar() { if (!guardado) return false; pedido = guardado; guardado = null; trocarPar(); return true; }
  // começou outro pedido: a montagem guardada sai, mas os botons avulsos e kits dela entram no pedido novo (nunca somem calados)
  function soltarGuardado() {
    if (!guardado || vazio()) return;
    const ex = guardado.extras;
    guardado = null;
    if (!contarExtras(ex)) return;
    pedido.extras ||= novosExtras();
    for (const tipo of ['botons', 'kits']) for (const [id, n] of Object.entries(ex[tipo] || {})) pedido.extras[tipo][id] = Math.min(99, (pedido.extras[tipo][id] || 0) + n);
    toast('Juntamos os botons que você já tinha escolhido.');
  }
  const vazio = () => pedido.pares.length === 1 && !par().tamanho && !nBotons(par()) && contarExtras(pedido.extras) === 0;
  function save() {
    if (restoring) return;
    soltarGuardado();
    try { localStorage.setItem('babuche-pedido', JSON.stringify({ t: codificar(guardado || pedido), who: { nome: who.nome.value, receber: who.receber.value, bairro: who.bairro.value, obs: who.obs.value, zona: zonaAtual(), pagar: pagarCom() } })); } catch { /* modo privado */ }
  }
  function restore(ped, w) {
    if (!ped) return false;
    restoring = true;
    pedido = limpar(ped, CATC);
    // pedido só de botons vindo sem par: o montador sempre tem um par aberto
    if (!pedido.pares.length && contarExtras(pedido.extras)) { pedido.pares.push(novoPar(MODELOS[0].id, MODELOS[0].cores?.[0]?.nome ?? '')); pedido.atual = 0; }
    if (w) { for (const f of ['nome', 'bairro', 'obs']) if (w[f]) who[f].value = w[f]; if (w.receber) who.receber.value = w.receber; if (w.zona && [...who.zona.options].some(o => o.value === w.zona)) who.zona.value = w.zona; $$('[name=pagar]', who).forEach(i => (i.checked = i.value === w.pagar)); }
    restoring = false;
    return pedido.pares.length > 0;
  }

  /* mensagem pro WhatsApp da loja */
  const WPP_NUM = numeroWpp(LOJA.whatsapp);
  function message() {
    const c = conta();
    const taxa = taxaEntrega(c.total), zona = zonaAtual();
    const lugar = zona && zona !== FORA ? zona : who.bairro.value.trim();
    const receber = who.receber.value === 'entrega' ? `Entrega${lugar ? ` em ${lugar}` : ''} (${taxa == null ? 'combinar valor' : taxa ? brl(taxa) : 'grátis'})` : 'Retirar na loja';
    const L = [LOJA.saudacao.trim() || SAUDACAO, '', `*Nome:* ${who.nome.value.trim()}`, ''];
    const pares = contam();
    pares.forEach((p, i) => {
      const m = MOD[p.modelo], l = c.linhas[i], bs = resumo(p);
      L.push(`*Par ${i + 1}:* ${m?.nome}${m?.marca ? ` (${m.marca})` : ''} · ${p.cor} · Nº ${sizeTxt(p.tamanho)}`);
      L.push(`Botons: ${bs.length ? bs.join(', ') : 'sem botons'}`);
      L.push(`Valor: ${brl(l.subtotal)} (babuche ${brl(l.babuche)}${l.botons.map(b => ` + ${b.n}x ${b.nome} ${brl(b.n * b.price)}`).join('')}${l.letras.length ? ` + ${l.letras.length}x letra ${brl(l.letras.length * l.precoLetra)}` : ''})`, '');
    });
    if (c.avulsos.length) L.push(`*Botons avulsos:* ${c.avulsos.map(a => `${a.n}x ${a.nome} (${brlS(a.n * a.price)})`).join(', ')}`);
    if (c.kits.length) L.push(`*Kits:* ${c.kits.map(k => `${k.n}x ${k.nome}, ${plural(k.qtd, 'boton', 'botons')} (${brlS(k.n * k.preco)})`).join('; ')}`);
    if (c.avulsos.length || c.kits.length) L.push('');
    if (c.combos.length) { L.push('*Combos:*', ...c.combos.map(k => `• ${k.nome}${k.vezes > 1 ? ` (${k.vezes}x)` : ''}: −${brl(k.desconto)}`), ''); }
    L.push(`*Total:* ${brl(c.total + (taxa || 0))}${taxa ? ' com a entrega' : ''}${c.economia ? ` (economia de ${brl(c.economia)})` : ''}`, `*Receber:* ${receber}`);
    if (pagarCom()) L.push(`*Pagamento:* ${pagarCom()}`);
    if (who.obs.value.trim()) L.push(`*Recado:* ${who.obs.value.trim()}`);
    if (paresDeVerdade(pares).length) L.push('', 'Pode montar e me mandar a foto pra eu aprovar 😊');
    return L.join('\n');
  }

  /* passo 4: o pedido (lista de pares, combos e envio) */
  // confere o que falta antes de enviar; leva a pessoa até o campo
  function conferir() {
    if (PAUSA) { toast(PAUSA); return false; }
    if (!temAlgo()) { toast('Escolha uma babuche ou botons pra enviar.'); return false; }
    // par com botons e sem número continua barrando (par em branco não entra)
    const pares = paresDeVerdade(pedido.pares), sem = pares.findIndex(p => !p.tamanho);
    if (sem >= 0) {
      pedido.atual = pedido.pares.indexOf(pares[sem]); trocarPar(); go(2);
      toast(pares.length > 1 ? `Escolha o número do par ${sem + 1}.` : 'Escolha o número da babuche.');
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
  // miniatura do par: a foto da cor escolhida
  function miniatura(p) {
    const m = MOD[p.modelo];
    if (!m) return null;
    const img = document.createElement('img');
    img.className = 'pedido__mini'; img.alt = ''; img.loading = 'lazy';
    mostrarFoto(img, m, m.cores?.find(c => c.nome === p.cor) || m.cores?.[0]);
    return img;
  }
  let listaFeita = '';
  const sendBtn = $('#send');
  const SEND_TXT = sendBtn.lastChild.textContent;
  refreshSend = () => {
    const c = conta(), lista = $('#pedido');
    // digitar o nome não refaz a lista (só muda quando o pedido muda)
    const chave = codificar(pedido);
    if (step === 3 && chave !== listaFeita) {
    listaFeita = chave;
    // c.linhas segue contam(); i é o índice do par em pedido.pares (Editar, Repetir e Remover usam ele)
    lista.innerHTML = contam().map((p, k) => {
      const i = pedido.pares.indexOf(p), m = MOD[p.modelo], cor = m?.cores?.find(x => x.nome === p.cor);
      return `<li class="pedido__par${i === pedido.atual ? ' is-atual' : ''}" data-par="${i}">
        <span class="pedido__foto"><span class="pedido__cor" style="background:${esc(cor?.hex || '#ddd')}"></span></span>
        <div class="pedido__info"><b>Par ${k + 1}: ${esc(m?.nome)} ${esc(p.cor.toLowerCase())}</b>
          <small>${p.tamanho ? `Nº ${esc(sizeTxt(p.tamanho))}` : '<em>Falta o número</em>'} · ${nBotons(p) ? esc(`${nBotons(p)} ${nBotons(p) === 1 ? 'boton' : 'botons'}`) : 'sem botons'}</small></div>
        <b class="pedido__valor">${brl(c.linhas[k].subtotal)}</b>
        <div class="pedido__acoes">
          <button type="button" data-editar="${i}">Editar</button>
          <button type="button" data-repetir="${i}">Repetir</button>
          <button type="button" data-remover="${i}" aria-label="Remover par ${k + 1}">Remover</button>
        </div></li>`;
    }).join('') + [...c.avulsos.map(a => ({ ...a, tipo: 'botons', foto: INFO[a.id]?.url, sub: `Boton avulso · ${brlS(a.price)} cada`, valor: a.n * a.price })),
      ...c.kits.map(k => ({ ...k, tipo: 'kits', foto: fotoUrl(KIT[k.id]?.foto), sub: `Kit com ${plural(k.qtd, 'boton', 'botons')} · ${brlS(k.preco)} cada`, valor: k.n * k.preco }))].map(x => `<li class="pedido__par pedido__extra pedido__extra--${x.tipo}" data-extra="${x.tipo}:${esc(x.id)}">
        <span class="pedido__foto"><img class="pedido__mini pedido__mini--extra" src="${esc(x.foto)}" alt="" loading="lazy"></span>
        <div class="pedido__info"><b>${x.n}x ${esc(x.nome)}</b><small>${esc(x.sub)}</small></div>
        <b class="pedido__valor">${brl(x.valor)}</b>
        <div class="pedido__acoes">
          <span class="pedido__qtd" role="group" aria-label="Quantidade de ${esc(x.nome)}"><button type="button" data-ex-menos aria-label="Tirar um ${esc(x.nome)}">−</button><output aria-live="polite">${x.n}</output><button type="button" data-ex-mais aria-label="Mais um ${esc(x.nome)}"${x.n >= 99 ? ' disabled' : ''}>+</button></span>
          <button type="button" data-ex-remover aria-label="Remover ${esc(x.nome)}">Remover</button>
        </div></li>`).join('') || '<li class="pedido__vazio">Nada no pedido ainda.</li>';
    $$('[data-editar]', lista).forEach(b => b.addEventListener('click', () => { pedido.atual = +b.dataset.editar; trocarPar(); go(0); }));
    $$('[data-repetir]', lista).forEach(b => b.addEventListener('click', () => { const o = pedido.pares[+b.dataset.repetir]; pedido.pares.push({ ...structuredClone(o), tamanho: '' }); pedido.atual = pedido.pares.length - 1; trocarPar(); go(2); }));
    $$('[data-remover]', lista).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.remover;
      pedido.pares.splice(i, 1);
      // continua no mesmo par: se saiu um par antes dele, o índice anda uma casa
      if (i < pedido.atual || pedido.atual >= pedido.pares.length) pedido.atual--;
      pedido.atual = Math.max(0, pedido.atual);
      if (pedido.pares.length) trocarPar();
      else { $('#escolhidos').innerHTML = ''; update(); } // sem pares: a lista fica vazia
    }));
    $$('[data-par] .pedido__foto', lista).forEach(n => { const s = miniatura(pedido.pares[+n.closest('[data-par]').dataset.par]); if (s) n.replaceChildren(s); });
    }
    $('#combosAplicados').innerHTML = c.combos.length
      ? c.combos.map(k => `<p class="combo"><span>${esc(k.nome)}${k.vezes > 1 ? ` (${k.vezes}x)` : ''}</span><b>−${brl(k.desconto)}</b></p>`).join('') + `<p class="combo combo--eco">Você economizou ${brl(c.economia)}</p>`
      : '';
    const vazio = !temAlgo();
    $('#quaseCombo').innerHTML = faltaPraCombo(contam(), CTX, pedido.extras).slice(0, 2).map(q => `<p>${q.combo.tipo === 'pares' ? 'Falta só 1 par' : 'Falta só 1 boton'} pra ativar: <b>${esc(descreverCombo(q.combo, MODELOS))}</b></p>`).join('');
    const taxa = taxaEntrega(c.total), ent = who.receber.value === 'entrega';
    // nada no pedido: só o botão desligado (o par em branco não vira "Par 1 · Falta o número")
    $('#recap').hidden = vazio; lista.hidden = vazio;
    $('#recap').innerHTML = `<dl><div><dt>${vazio ? plural(contam().length, 'par', 'pares') : rotulo()}</dt><dd>${brl(c.subtotal)}</dd></div>${c.economia ? `<div><dt>Combos</dt><dd>−${brl(c.economia)}</dd></div>` : ''}<div><dt>${ent ? 'Entrega' : 'Retirada'}</dt><dd>${!ent ? 'Grátis, na loja' : taxa == null ? (ENT.bairros.length && !zonaAtual() ? 'Escolha o bairro' : 'A combinar') : taxa ? brl(taxa) : 'Grátis'}</dd></div></dl><p class="recap__total"><span>Total${ent && taxa == null ? ' sem a entrega' : ''}</span><b>${brl(c.total + (taxa || 0))}</b></p>`;
    sendBtn.setAttribute('aria-disabled', String(vazio));
    sendBtn.lastChild.textContent = vazio ? ' Escolha uma babuche ou botons' : SEND_TXT;
    const msg = message();
    if (WPP_NUM) {
      sendBtn.href = `https://wa.me/${WPP_NUM}?text=${encodeURIComponent(msg)}`;
      $('#sendNote').textContent = 'O pedido vai pronto. No WhatsApp, é só tocar em enviar; a loja te manda a foto pra aprovar.';
    } else {
      sendBtn.href = LINKS.wpp;
      $('#sendNote').textContent = 'Ao tocar, o pedido é copiado. Na conversa da loja, é só colar e enviar.';
    }
    sendBtn._msg = msg;
  };
  // − + e Remover dos avulsos e kits na lista (a lista é refeita: o foco volta pro mesmo botão)
  $('#pedido').addEventListener('click', e => {
    const b = e.target.closest('[data-ex-mais], [data-ex-menos], [data-ex-remover]'), li = b?.closest('[data-extra]');
    if (!b || !li || b.disabled) return;
    const [tipo, ...resto] = li.dataset.extra.split(':'), id = resto.join(':'), qual = ['data-ex-mais', 'data-ex-menos', 'data-ex-remover'].find(a => b.hasAttribute(a));
    mudarExtra(tipo, id, qual === 'data-ex-mais' ? 1 : qual === 'data-ex-menos' ? -1 : -99);
    const nova = $$('#pedido [data-extra]').find(x => x.dataset.extra === li.dataset.extra);
    (nova ? $(`[${qual}]`, nova) : $('#pedido button, #outroPar'))?.focus({ preventScroll: true });
  });
  sendBtn.addEventListener('click', e => {
    if (!conferir()) { e.preventDefault(); return; }
    if (WPP_NUM) toast('Abrindo o WhatsApp da loja…');
    else navigator.clipboard?.writeText(sendBtn._msg).then(() => toast('Pedido copiado! Cole na conversa e envie.'), () => {});
  });
  $('#outroPar').addEventListener('click', () => {
    // o par em branco que já existe (pedido só de botons) é o par novo
    const branco = pedido.pares.findIndex(p => !paresDeVerdade([p]).length);
    if (branco >= 0 && temAlgo()) pedido.atual = branco;
    else {
      const base = par() || { modelo: MODELOS[0].id, cor: MODELOS[0].cores?.[0]?.nome ?? '' };
      pedido.pares.push(novoPar(base.modelo, base.cor));
      pedido.atual = pedido.pares.length - 1;
    }
    trocarPar(); go(0);
    toast(`Par ${temAlgo() ? paresDeVerdade(pedido.pares).length + 1 : pedido.pares.length}: escolha o modelo e a cor.`);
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

  function syncContinuar() { $('#continuar').hidden = !guardado || step !== 0; }
  $('#continuar').addEventListener('click', () => retomar());

  /* começo: pedido do link > babuche lisa */
  if (TABS.length) renderTray(TABS[0]);
  let started = false;
  const fromLink = new URLSearchParams(location.search).get('par');
  if (fromLink) {
    started = restore(decodificar(fromLink, CATC));
    // link só de botons/kits (ou com eles) não é "par"
    if (started) { $('#shared').hidden = false; $('#sharedTxt').textContent = paresDeVerdade(pedido.pares).length && !contarExtras(pedido.extras) ? 'Par montado no site' : 'Pedido montado no site'; } else console.warn('Link do pedido inválido');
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
    if (started && (pedido.pares.some(p => p.tamanho || nBotons(p)) || contarExtras(pedido.extras))) guardado = pedido;
    started = false;
  }
  if (!started) {
    const m = MODELOS[0];
    pedido = { pares: [novoPar(m.id, m.cores?.[0]?.nome ?? '')], atual: 0, extras: novosExtras() };
  }
  trocarPar();
  syncReceber(); refreshSend(); go(0, false);
  $('#sharedX').addEventListener('click', () => { $('#shared').hidden = true; history.replaceState(null, '', location.pathname + '#monte'); });

  /* avaliações de clientes */
  const AVAS = LOJA.avaliacoes.filter(a => a.ativo);
  if (AVAS.length) {
    $('#avaliacoes').hidden = false;
    $('#avaliacoes .avas__list').innerHTML = AVAS.map(a => `<li>${a.foto ? `<img src="${esc(fotoUrl(a.foto))}" alt="Foto enviada por ${esc(a.nome)}" loading="lazy" decoding="async">` : ''}<blockquote>${esc(a.texto)}</blockquote><b>${esc(a.nome)}</b></li>`).join('');
  }

  /* ================= Catálogo: cada cor de cada modelo ================= */
  const ITENS = itensCatalogo(MODELOS), catLista = $('#catLista');
  if (!ITENS.length) $('#catalogo')?.remove();
  else {
    const MARCAS = marcasDe(MODELOS);
    // filtra por marca quando há mais de uma; senão, por modelo
    const porMarca = MARCAS.length > 1, chave = i => (porMarca ? i.marca.toLowerCase() : i.modelo);
    const filtros = porMarca ? MARCAS.map(m => ({ id: m.toLowerCase(), nome: m })) : MODELOS.map(m => ({ id: m.id, nome: m.nome }));
    if (filtros.length > 1) {
      const box = $('#catFiltros');
      box.hidden = false;
      box.innerHTML = [{ id: '', nome: 'Todas' }, ...filtros].map((f, k) => `<button type="button" class="fchip" aria-pressed="${k === 0}" data-cf="${esc(f.id)}">${esc(f.nome)}</button>`).join('');
    }
    const desde = it => (MOD[it.modelo] && precoMin(MOD[it.modelo]) < MOD[it.modelo].preco ? '<small>desde</small> ' : '');
    catLista.innerHTML = ITENS.map((it, k) => `<li class="catc" data-cf="${esc(chave(it))}"><button type="button" data-item="${k}" aria-label="Escolher ${esc(it.nome)} ${esc(it.cor)}${it.marca ? `, ${esc(it.marca)}` : ''}"><span class="catc__foto"><img alt="" decoding="async">${it.real ? '' : '<small>cor aproximada</small>'}</span><span class="catc__txt">${it.marca ? `<small>${esc(it.marca)}</small>` : ''}<b>${esc(it.nome)}</b><span class="catc__cor"><i style="background:${esc(it.hex || '#ddd')}"></i>${esc(it.cor)}</span></span><span class="catc__preco">${desde(it)}${brlS(it.preco)}</span></button></li>`).join('');
    const cards = $$('.catc', catLista);
    // a foto (e a pintura da cor) só é feita quando o cartão chega perto da tela
    const verFoto = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      verFoto.unobserve(e.target);
      const it = ITENS[+$('[data-item]', e.target).dataset.item], m = MOD[it.modelo];
      mostrarFoto($('img', e.target), m, m.cores.find(c => c.nome === it.cor));
    }), { rootMargin: '300px 0px' });
    cards.forEach(c => verFoto.observe(c));
    const LIMITE = 8, mais = $('#catMais');
    let filtro = '';
    function mostrar(todas = false) {
      let n = 0;
      cards.forEach(c => { const ok = !filtro || c.dataset.cf === filtro; c.hidden = !ok || (!todas && !filtro && ++n > LIMITE); });
      mais.hidden = !cards.some(c => c.hidden && (!filtro || c.dataset.cf === filtro));
      mais.textContent = `Ver todas as cores (${ITENS.length})`;
    }
    mostrar();
    mais.addEventListener('click', () => { mostrar(true); window.ScrollTrigger?.refresh(); });
    $$('#catFiltros [data-cf]').forEach(b => b.addEventListener('click', () => {
      $$('#catFiltros [data-cf]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      filtro = b.dataset.cf; mostrar(); window.ScrollTrigger?.refresh();
    }));
    $$('[data-item]', catLista).forEach(b => b.addEventListener('click', () => {
      const it = ITENS[+b.dataset.item];
      // par que já tem número fica como está: a babuche do catálogo vira um par novo
      if (!par() || par().tamanho) { pedido.pares.push(novoPar(it.modelo, it.cor)); pedido.atual = pedido.pares.length - 1; trocarPar(); }
      else trocarModelo(it.modelo, it.cor);
      go(1);
      toast(`${it.nome} ${it.cor.toLowerCase()} escolhida! Agora os botons.`);
    }));
  }

  /* ================= Botons: kits prontos e botons avulsos ================= */
  // tudo entra no mesmo pedido; com um pedido guardado, ele volta antes do item novo entrar
  function mudarExtra(tipo, id, delta) {
    if (retomar()) toast('Juntamos com o pedido que você tinha começado.');
    pedido.extras ||= novosExtras();
    const m = pedido.extras[tipo], n = Math.min(99, Math.max(0, (m[id] || 0) + delta));
    if (n) m[id] = n; else delete m[id];
    update();
  }
  // barra fixa: o pedido aparece em qualquer parte da página, menos dentro do montador
  const barra = $('#barraPedido');
  let monteNaTela = false;
  function barraPedido() {
    // par em branco (sem número e sem botons) não conta nem soma
    // conta o pedido guardado também (quem volta com um pedido só de botons vê a barra)
    const o = guardado || pedido, n = contarExtras(o.extras) + paresDeVerdade(o.pares).length;
    const on = n > 0 && !monteNaTela;
    if (on) { $('#barraN').textContent = `${n} ${n === 1 ? 'item' : 'itens'}`; const t = conta(o).total; $('#barraTotal').textContent = brl(t + (taxaEntrega(t) || 0)); }
    barra.hidden = !on;
    document.body.classList.toggle('tem-barra', on);
  }
  new IntersectionObserver(es => es.forEach(e => { monteNaTela = e.isIntersecting; barraPedido(); })).observe($('#monte'));
  barra.addEventListener('click', () => { retomar(); go(3); });
  const botSec = $('#botons');
  if (botSec) {
    const ROTULO = { emb: 'Emborrachado', '3d': '3D', ouro: 'Dourado' };
    const AVULSOS = CAT.pins.filter(p => INFO[p.id]);
    const POR_VEZ = 12;
    const filtroBot = { busca: '', tipo: '', limite: POR_VEZ };
    const extrasVistos = () => (guardado || pedido).extras || novosExtras();
    const passo = (nome, n) => `<span class="botc__qtd" role="group" aria-label="Quantidade de ${esc(nome)}"><button type="button" data-menos aria-label="Tirar um ${esc(nome)}"${n ? '' : ' disabled'}>−</button><output class="qtd" aria-live="polite">${n}</output><button type="button" data-mais aria-label="Mais um ${esc(nome)}"${n >= 99 ? ' disabled' : ''}>+</button></span>`;
    const acaoKit = (k, n) => (n ? passo(k.nome, n) : `<button type="button" class="botc__add" data-mais aria-label="Adicionar ${esc(k.nome)}">Adicionar</button>`);

    // abas: Kits só existe com kit, e aí abre primeiro
    const abas = $('.bot__abas', botSec), pKits = $('#botKits'), pAvulsos = $('#botAvulsos');
    function abrirAba(qual) {
      $$('[data-aba]', abas).forEach(b => { b.setAttribute('aria-selected', String(b.dataset.aba === qual)); b.tabIndex = b.dataset.aba === qual ? 0 : -1; });
      pKits.hidden = qual !== 'kits'; pAvulsos.hidden = qual !== 'avulsos';
    }
    if (KITS.length) {
      abas.hidden = false;
      abas.innerHTML = `<button type="button" role="tab" id="abaKits" data-aba="kits" aria-controls="botKits">Kits prontos <small>${KITS.length}</small></button><button type="button" role="tab" id="abaAvulsos" data-aba="avulsos" aria-controls="botAvulsos">Avulsos <small>${AVULSOS.length}</small></button>`;
      pKits.setAttribute('aria-labelledby', 'abaKits'); pAvulsos.setAttribute('aria-labelledby', 'abaAvulsos');
      $$('[data-aba]', abas).forEach(b => b.addEventListener('click', () => abrirAba(b.dataset.aba)));
      abas.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const prox = $('[data-aba]:not([aria-selected="true"])', abas); abrirAba(prox.dataset.aba); prox.focus();
      });
      abrirAba('kits');
      const ex = extrasVistos().kits;
      $('#botKitLista').innerHTML = KITS.map(k => `<li class="botc botc--kit${ex[k.id] ? ' is-on' : ''}" data-kit="${esc(k.id)}"><span class="botc__foto"><img src="${esc(fotoUrl(k.foto))}" alt="Foto do ${esc(k.nome)}" loading="lazy" decoding="async"></span><span class="botc__txt"><b class="botc__nome">${esc(k.nome)}</b><small>${k.qtd} ${k.qtd === 1 ? 'boton' : 'botons'}</small>${k.descricao ? `<span class="botc__desc">${esc(k.descricao)}</span>` : ''}</span><span class="botc__preco">${brlS(k.preco)}</span><span class="botc__acao">${acaoKit(k, ex[k.id] || 0)}</span></li>`).join('');
    } else {
      abas.remove();
      pAvulsos.removeAttribute('role'); pKits.remove();
    }

    // avulsos: busca, tipo e 12 por vez (só os mostrados vão para a página)
    const tipos = Object.keys(ROTULO).filter(t => AVULSOS.some(p => p.tipo === t));
    if (tipos.length > 1) {
      const box = $('#botTipos');
      box.hidden = false;
      box.innerHTML = ['', ...tipos].map(t => `<button type="button" class="fchip" data-bt="${t}" aria-pressed="${t === ''}">${t ? ROTULO[t] : 'Todos'}</button>`).join('');
      $$('[data-bt]', box).forEach(b => b.addEventListener('click', () => {
        $$('[data-bt]', box).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        filtroBot.tipo = b.dataset.bt; filtroBot.limite = POR_VEZ; renderAvulsos();
      }));
    }
    const lista = $('#botLista'), mais = $('#botMais');
    function renderAvulsos() {
      const achados = filtrarBotons(AVULSOS, filtroBot), ex = extrasVistos().botons;
      lista.innerHTML = achados.slice(0, filtroBot.limite).map(p => {
        const i = INFO[p.id], n = ex[p.id] || 0;
        return `<li class="botc${n ? ' is-on' : ''}" data-bot="${esc(p.id)}" data-tipo="${esc(p.tipo)}"><span class="botc__foto botc__foto--pin"><img src="${esc(i.url)}" alt="" loading="lazy" decoding="async"></span><span class="botc__txt"><b class="botc__nome">${esc(i.nome)}</b><small>${ROTULO[p.tipo] || ''}</small></span><span class="botc__preco">${brlS(i.price)}</span><span class="botc__acao">${passo(i.nome, n)}</span></li>`;
      }).join('');
      $('#botVazio').hidden = achados.length > 0;
      const resta = achados.length - filtroBot.limite;
      mais.hidden = resta <= 0;
      mais.textContent = `Ver mais (${Math.max(0, resta)})`;
    }
    $('#botBusca').addEventListener('input', e => { filtroBot.busca = e.target.value; filtroBot.limite = POR_VEZ; renderAvulsos(); });
    mais.addEventListener('click', () => {
      const primeiro = lista.children.length;
      filtroBot.limite += POR_VEZ; renderAvulsos(); window.ScrollTrigger?.refresh();
      lista.children[primeiro]?.querySelector('[data-mais]')?.focus({ preventScroll: true });
    });
    renderAvulsos();

    // − e + (os dois tipos de cartão)
    botSec.addEventListener('click', e => {
      const b = e.target.closest('[data-mais], [data-menos]'), c = b?.closest('[data-bot], [data-kit]');
      if (!b || !c || b.disabled) return;
      const tipo = c.dataset.kit ? 'kits' : 'botons', id = c.dataset.kit || c.dataset.bot;
      mudarExtra(tipo, id, b.hasAttribute('data-mais') ? 1 : -1);
      if (G) G.fromTo($('.qtd', c) || b, { scale: 1.35 }, { scale: 1, duration: .35, ease: 'back.out(3)' });
    });
    // quantidades na tela seguem o pedido (sem refazer a lista)
    syncBotons = () => {
      const ex = extrasVistos();
      $$('[data-bot]', lista).forEach(c => {
        const n = ex.botons[c.dataset.bot] || 0;
        $('.qtd', c).textContent = n; $('[data-menos]', c).disabled = !n; $('[data-mais]', c).disabled = n >= 99;
        c.classList.toggle('is-on', n > 0);
      });
      $$('[data-kit]', botSec).forEach(c => {
        const k = KIT[c.dataset.kit], n = ex.kits[k.id] || 0, acao = $('.botc__acao', c), tinha = !!$('.qtd', acao);
        c.classList.toggle('is-on', n > 0);
        if (tinha !== n > 0) {
          const foco = acao.contains(document.activeElement);
          acao.innerHTML = acaoKit(k, n);
          if (foco) $(n ? '[data-mais]' : '.botc__add', acao)?.focus({ preventScroll: true });
          return;
        }
        if (n) { $('.qtd', acao).textContent = n; $('[data-mais]', acao).disabled = n >= 99; }
      });
    };
  }

  const syncCartoes = syncBotons;
  syncBotons = () => { syncCartoes(); barraPedido(); };
  syncBotons();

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
    $('#vitrine .filters').innerHTML = [{ id: 'all', nome: 'Todas' }, ...usados].map((t, k) => `<button type="button" class="fchip" aria-pressed="${k === 0}" data-f="${esc(t.id)}">${esc(t.nome)}</button>`).join('');
    $('#vitrine .filters').hidden = !usados.length;
    const quero = p => `Oi! Quero uma babuche igual à da vitrine do site: ${p.titulo}${p.preco != null ? ` (${brlS(p.preco)})` : ''}`;
    sheetList.innerHTML = CAT.posts.map((p, i) => `<li class="stk" data-tags="${esc((p.tags || []).join(' '))}"><a href="${esc(/^https?:/i.test(p.link || '') ? p.link : LINKS.insta)}" target="_blank" rel="noopener"><span class="stk__img"><img src="${esc(fotoUrl(p.foto))}" alt="${esc(p.alt || p.titulo)}" loading="lazy" decoding="async"></span><span class="stk__name">${esc(p.titulo)}</span></a><div class="stk__compra">${p.preco != null ? `<b>${brlS(p.preco)}</b>` : ''}<button type="button" class="btn btn--green stk__quero" data-quero="${i}" aria-label="Quero igual: ${esc(p.titulo)}">Quero igual</button></div></li>`).join('');
    $$('[data-quero]', sheetList).forEach(b => b.addEventListener('click', () => {
      const t = quero(CAT.posts[+b.dataset.quero]);
      if (!WPP_NUM) navigator.clipboard?.writeText(t).then(() => toast('Mensagem copiada! Cole na conversa da loja.'), () => {});
      window.open(linkWpp(LOJA, t), '_blank', 'noopener');
    }));
  }
  const stks = $$('.stk');
  $$('#vitrine .fchip').forEach(c => { if (c.dataset.f !== 'all' && !stks.some(s => s.dataset.tags.split(' ').includes(c.dataset.f))) c.hidden = true; });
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
  $$('#vitrine .fchip').forEach(chip => chip.addEventListener('click', () => {
    $$('#vitrine .fchip').forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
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
  if ($('#vitrine')) pop('#vitrine .fchip', '#vitrine .filters', { y: 20, stagger: .05 });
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
