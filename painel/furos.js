// Marcador de furos do painel: toque na foto adiciona um furo, toque num furo seleciona, arrastar move.
// Com zoom, arrastar o fundo passeia pela foto. A linha tracejada separa o pé esquerdo do direito.
import { fotoUrl } from '../store.js';
import { RAIO } from '../palco-foto.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent?.appendChild(n); return n; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const arred = (v, c = 1e4) => Math.round(v * c) / c;
const VW = 1000, ZOOMS = [1, 2, 3];

// move (dx, dy) e abre/fecha (k) todos os furos de uma vez; null quando algum sairia da foto
export function ajustarTodos({ furos, divisa }, { dx = 0, dy = 0, k = 1 }) {
  if (!furos.length) return null;
  const cx = furos.reduce((s, f) => s + f.x, 0) / furos.length, cy = furos.reduce((s, f) => s + f.y, 0) / furos.length;
  const novos = furos.map(f => ({ ...f, x: arred(cx + (f.x - cx) * k + dx), y: arred(cy + (f.y - cy) * k + dy) }));
  if (novos.some(f => f.x < 0 || f.x > 1 || f.y < 0 || f.y > 1)) return null;
  return { furos: novos, divisa: Math.min(1, Math.max(0, arred(cx + (divisa - cx) * k + dx))) };
}

// outros: modelos de onde dá pra copiar os furos
export function abrirFuros(container, modelo, onChange, { amostras = [], outros = [], avisar = () => {} } = {}) {
  container.innerHTML = '';
  if (!modelo.foto) {
    container.innerHTML = '<p class="furos__vazio">Suba a foto da babuche lisa na etapa Foto pra marcar os furos.</p>';
    return { destruir() { container.innerHTML = ''; } };
  }
  const VH = Math.round(VW / (modelo.aspecto || 1.6));
  modelo.furos ||= [];
  const novoId = () => 'f' + Math.random().toString(36).slice(2, 8);
  modelo.furos.forEach(f => (f.id ||= novoId())); // id fixo: pedidos salvos seguem o furo mesmo se outro for apagado
  modelo.divisa ??= 0.5;
  const wrap = document.createElement('div'); wrap.className = 'furos';
  const svg = el('svg', { viewBox: `0 0 ${VW} ${VH}`, role: 'img', 'aria-label': 'Foto do modelo com os furos marcados' }, wrap);
  el('image', { href: fotoUrl(modelo.foto), width: VW, height: VH, preserveAspectRatio: 'none' }, svg);
  const linha = el('line', { class: 'furos__divisa', y1: 0, y2: VH }, svg);
  const gF = el('g', {}, svg);
  const tools = document.createElement('div'); tools.className = 'furos__tools';
  tools.innerHTML = `<div class="furos__zoom"><button type="button" class="btn btn--white" data-zoom="-1" aria-label="Diminuir a foto">−</button><b aria-live="polite" data-zoomtxt></b><button type="button" class="btn btn--white" data-zoom="1" aria-label="Aumentar a foto">+</button><button type="button" class="btn btn--white" data-desfazer disabled>Desfazer</button></div>
    <div class="furos__sel" hidden>
      <label class="zoom"><span>Tamanho do boton</span><input type="range" min=".5" max="1.4" step=".02" data-tam aria-label="Tamanho do boton neste furo"></label>
      <button type="button" class="btn btn--white" data-apagar>Apagar furo</button>
    </div>
    <p class="furos__dica">Aumente a foto e toque em cada furo. Arraste uma bolinha pra acertar o lugar, ou arraste a foto pra passear. A linha tracejada separa os pés.</p>
    <div class="row"><span class="furos__conta"></span><button type="button" class="btn btn--white" data-ver aria-pressed="false">Ver com botons</button></div>
    ${outros.length ? `<label class="field">Copiar os furos de outro modelo<select data-copiar><option value="">Escolha o modelo…</option>${outros.map(o => `<option value="${esc(o.id)}">${esc(o.nome)} (${o.furos.length} furos)</option>`).join('')}</select></label>` : ''}
    <details class="furos__todos" data-todos><summary>Ajustar todos os furos juntos</summary>
      <div class="furos__setas">
        ${[['-1,0', '←', 'pra esquerda'], ['0,-1', '↑', 'pra cima'], ['0,1', '↓', 'pra baixo'], ['1,0', '→', 'pra direita']].map(([d, s, t]) => `<button type="button" class="btn btn--white" data-mover="${d}" aria-label="Mover todos ${t}">${s}</button>`).join('')}
        <button type="button" class="btn btn--white" data-abrir="0.96">Juntar</button><button type="button" class="btn btn--white" data-abrir="1.04">Espalhar</button>
      </div></details>`;
  container.append(wrap, tools);
  const t = s => tools.querySelector(s);
  let sel = -1, ver = false, zoom = 1;

  /* desfazer: guarda como estava antes de cada mudança */
  const passado = [];
  const foto = () => JSON.stringify([modelo.furos, modelo.divisa]);
  const guardar = (antes = foto()) => { if (passado.at(-1) !== antes) passado.push(antes); if (passado.length > 40) passado.shift(); };
  t('[data-desfazer]').addEventListener('click', () => { const a = passado.pop(); if (!a) return; [modelo.furos, modelo.divisa] = JSON.parse(a); sel = -1; mudou(); });

  // quantas unidades do desenho cabem em 1 px da tela, pra bolinha ter sempre o mesmo tamanho no dedo
  const porPx = () => VW / (svg.getBoundingClientRect().width || 340);
  function desenhar() {
    const u = porPx();
    linha.setAttribute('x1', modelo.divisa * VW); linha.setAttribute('x2', modelo.divisa * VW);
    gF.innerHTML = '';
    modelo.furos.forEach((f, i) => {
      const g = el('g', { class: `furo${i === sel ? ' is-sel' : ''}${f.x < modelo.divisa ? ' is-esq' : ''}`, 'data-i': i, transform: `translate(${f.x * VW} ${f.y * VH})` }, gF);
      const r = RAIO * VW * (f.s || 1);
      if (ver && amostras.length) { el('image', { href: amostras[i % amostras.length], x: -r, y: -r, width: 2 * r, height: 2 * r, preserveAspectRatio: 'xMidYMid meet' }, g); if (i !== sel) return; }
      if (i === sel) el('circle', { r, class: 'furo__boton', 'stroke-width': 2 * u }, g);
      if (ver && amostras.length) return;
      el('circle', { r: (zoom === 1 ? 8 : 11) * u, 'stroke-width': 2 * u }, g);
      const n = el('text', { y: (zoom === 1 ? 3 : 4) * u, 'text-anchor': 'middle' }, g); n.style.fontSize = (zoom === 1 ? 8.5 : 11) * u + 'px'; n.textContent = i + 1;
    });
    const esq = modelo.furos.filter(f => f.x < modelo.divisa).length;
    t('.furos__conta').textContent = `${esq} furos no pé esquerdo, ${modelo.furos.length - esq} no direito`;
    t('.furos__sel').hidden = sel < 0;
    if (sel >= 0) t('[data-tam]').value = modelo.furos[sel].s || 1;
    t('[data-zoomtxt]').textContent = `${zoom}x`;
    t('[data-zoom="-1"]').disabled = zoom === ZOOMS[0]; t('[data-zoom="1"]').disabled = zoom === ZOOMS.at(-1);
    t('[data-desfazer]').disabled = !passado.length;
  }
  const mudou = () => { desenhar(); onChange(modelo); };
  // a etapa pode abrir escondida: quando a foto ganha tamanho, as bolinhas se acertam
  let larg = 0;
  const olho = new ResizeObserver(() => { const w = svg.getBoundingClientRect().width; if (w && Math.abs(w - larg) > 1) { larg = w; desenhar(); } });
  olho.observe(svg);

  function porZoom(z) {
    const h1 = wrap.clientWidth * VH / VW, r = svg.getBoundingClientRect(), w = wrap.getBoundingClientRect();
    // o furo escolhido (ou o meio do que está na tela) continua no meio
    const c = sel >= 0 ? modelo.furos[sel] : zoom === 1 && modelo.furos.length ? { x: modelo.furos.reduce((s, f) => s + f.x, 0) / modelo.furos.length, y: modelo.furos.reduce((s, f) => s + f.y, 0) / modelo.furos.length } : { x: (w.left + w.width / 2 - r.left) / r.width, y: (w.top + w.height / 2 - r.top) / r.height };
    zoom = z;
    svg.style.width = z * 100 + '%';
    wrap.style.height = z === 1 ? '' : Math.min(h1 * z, Math.max(h1, innerHeight * .46)) + 'px';
    const n = svg.getBoundingClientRect();
    wrap.scrollLeft = c.x * n.width - wrap.clientWidth / 2; wrap.scrollTop = c.y * n.height - wrap.clientHeight / 2;
    larg = n.width; desenhar();
    wrap.scrollIntoView({ block: 'nearest' });
  }
  tools.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => { const z = ZOOMS[ZOOMS.indexOf(zoom) + Number(b.dataset.zoom)]; if (z) porZoom(z); }));

  const ponto = e => { const r = svg.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; };
  // vale a bolinha mais perto do dedo, não a que está por cima
  function perto(e) {
    const r = svg.getBoundingClientRect(); let b = -1, bd = zoom === 1 ? 12 : 17;
    modelo.furos.forEach((f, i) => { const d = Math.hypot(r.left + f.x * r.width - e.clientX, r.top + f.y * r.height - e.clientY); if (d < bd) { bd = d; b = i; } });
    return b;
  }
  let arr = null;
  svg.addEventListener('pointerdown', e => {
    if (!e.isPrimary) { arr = null; return; }
    const i = perto(e), r = svg.getBoundingClientRect();
    arr = { i, alca: i < 0 && Math.abs(r.left + modelo.divisa * r.width - e.clientX) < 12, x0: e.clientX, y0: e.clientY, sl: wrap.scrollLeft, st: wrap.scrollTop, mexeu: false, antes: foto() };
    svg.setPointerCapture(e.pointerId); e.preventDefault();
  });
  svg.addEventListener('pointermove', e => {
    if (!arr) return;
    if (Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) > 5) arr.mexeu = true;
    if (!arr.mexeu) return;
    const p = ponto(e);
    if (arr.alca) { modelo.divisa = arred(p.x, 1000); desenhar(); }
    else if (arr.i >= 0) { Object.assign(modelo.furos[arr.i], { x: arred(p.x), y: arred(p.y) }); sel = arr.i; desenhar(); }
    else { wrap.scrollLeft = arr.sl - (e.clientX - arr.x0); wrap.scrollTop = arr.st - (e.clientY - arr.y0); }
  });
  svg.addEventListener('pointerup', e => {
    if (!arr) return;
    const a = arr; arr = null;
    if (a.mexeu) { if (a.alca || a.i >= 0) { guardar(a.antes); mudou(); } return; }
    if (a.i >= 0) { sel = sel === a.i ? -1 : a.i; desenhar(); return; }
    if (a.alca) return;
    const p = ponto(e);
    guardar();
    modelo.furos.push({ id: novoId(), x: arred(p.x), y: arred(p.y), s: 0.9 });
    sel = modelo.furos.length - 1;
    mudou();
  });
  svg.addEventListener('pointercancel', () => { if (arr?.mexeu && (arr.alca || arr.i >= 0)) { guardar(arr.antes); mudou(); } arr = null; });

  let antesTam = null;
  t('[data-tam]').addEventListener('input', e => { if (sel < 0) return; antesTam ??= foto(); modelo.furos[sel].s = Number(e.target.value); mudou(); });
  t('[data-tam]').addEventListener('change', () => { if (antesTam) { guardar(antesTam); antesTam = null; desenhar(); } });
  t('[data-apagar]').addEventListener('click', () => { if (sel >= 0) { guardar(); modelo.furos.splice(sel, 1); sel = -1; mudou(); } });
  t('[data-ver]').addEventListener('click', e => { ver = !ver; e.currentTarget.setAttribute('aria-pressed', String(ver)); desenhar(); });
  t('[data-copiar]')?.addEventListener('change', e => {
    const o = outros.find(x => x.id === e.target.value); e.target.value = '';
    if (!o || (modelo.furos.length && !confirm(`Trocar os furos marcados pelos de “${o.nome}”?`))) return;
    guardar(); modelo.furos = structuredClone(o.furos); modelo.furos.forEach(f => (f.id ||= novoId())); modelo.divisa = o.divisa ?? 0.5; sel = -1; mudou();
    t('[data-todos]').open = false; avisar('Furos copiados. Se a foto for diferente, use “Ajustar todos”.');
  });
  const todos = v => { const r = ajustarTodos(modelo, v); if (!r) { if (modelo.furos.length) avisar('Um furo sairia da foto.'); return; } guardar(); Object.assign(modelo, r); mudou(); };
  tools.querySelectorAll('[data-mover]').forEach(b => b.addEventListener('click', () => { const [x, y] = b.dataset.mover.split(',').map(Number); todos({ dx: x * .01, dy: y * .01 }); }));
  tools.querySelectorAll('[data-abrir]').forEach(b => b.addEventListener('click', () => todos({ k: Number(b.dataset.abrir) })));
  desenhar();
  return { destruir() { olho.disconnect(); container.innerHTML = ''; } };
}
