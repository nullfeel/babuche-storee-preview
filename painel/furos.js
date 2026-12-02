// Marcador de furos do painel: toque na foto adiciona um furo, toque num furo seleciona, arrastar move.
// A linha tracejada separa o pé esquerdo do direito.
import { fotoUrl } from '../store.js';
import { RAIO } from '../palco-foto.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent?.appendChild(n); return n; };
const VW = 1000;

export function abrirFuros(container, modelo, onChange, { amostras = [] } = {}) {
  container.innerHTML = '';
  if (!modelo.foto) {
    container.innerHTML = '<p class="furos__vazio">Suba a foto da babuche lisa pra marcar os furos.</p>';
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
  const alca = el('rect', { class: 'furos__alca', y: 0, width: 36, height: VH }, svg);
  const gF = el('g', {}, svg);
  const tools = document.createElement('div'); tools.className = 'furos__tools';
  tools.innerHTML = `<p class="furos__dica">Toque na foto pra marcar um furo. Toque num furo pra mudar o tamanho ou apagar. A linha tracejada separa o pé esquerdo do direito.</p>
    <div class="furos__sel" hidden>
      <label class="zoom"><span>Tamanho</span><input type="range" min=".5" max="1.4" step=".02" data-tam aria-label="Tamanho do boton neste furo"></label>
      <button type="button" class="btn btn--white" data-apagar>Apagar furo</button>
    </div>
    <div class="row"><span class="furos__conta"></span><button type="button" class="btn btn--white" data-ver aria-pressed="false">Ver com botons</button></div>`;
  container.append(wrap, tools);
  let sel = -1, ver = false;

  function desenhar() {
    linha.setAttribute('x1', modelo.divisa * VW); linha.setAttribute('x2', modelo.divisa * VW);
    alca.setAttribute('x', modelo.divisa * VW - 18);
    gF.innerHTML = '';
    modelo.furos.forEach((f, i) => {
      const g = el('g', { class: `furo${i === sel ? ' is-sel' : ''}${f.x < modelo.divisa ? ' is-esq' : ''}`, 'data-i': i, transform: `translate(${f.x * VW} ${f.y * VH})` }, gF);
      const r = RAIO * VW * (f.s || 1);
      if (ver && amostras.length) el('image', { href: amostras[i % amostras.length], x: -r, y: -r, width: 2 * r, height: 2 * r, preserveAspectRatio: 'xMidYMid meet' }, g);
      else el('circle', { r }, g);
      el('text', { y: 5, 'text-anchor': 'middle' }, g).textContent = i + 1;
    });
    const esq = modelo.furos.filter(f => f.x < modelo.divisa).length;
    tools.querySelector('.furos__conta').textContent = `${esq} furos no pé esquerdo, ${modelo.furos.length - esq} no direito`;
    const box = tools.querySelector('.furos__sel');
    box.hidden = sel < 0;
    if (sel >= 0) tools.querySelector('[data-tam]').value = modelo.furos[sel].s || 1;
  }
  const mudou = () => { desenhar(); onChange(modelo); };

  const ponto = e => { const m = svg.getScreenCTM().inverse(), p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(m); return { x: Math.min(1, Math.max(0, q.x / VW)), y: Math.min(1, Math.max(0, q.y / VH)) }; };
  let arr = null;
  svg.addEventListener('pointerdown', e => {
    const g = e.target.closest('.furo');
    const naAlca = e.target === alca;
    arr = { i: g ? +g.dataset.i : -1, alca: naAlca, x0: e.clientX, y0: e.clientY, mexeu: false };
    if (g || naAlca) { svg.setPointerCapture(e.pointerId); e.preventDefault(); }
  });
  svg.addEventListener('pointermove', e => {
    if (!arr) return;
    if (Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) > 5) arr.mexeu = true;
    if (!arr.mexeu) return;
    const p = ponto(e);
    if (arr.alca) { modelo.divisa = Math.round(p.x * 1000) / 1000; desenhar(); }
    else if (arr.i >= 0) { Object.assign(modelo.furos[arr.i], { x: Math.round(p.x * 10000) / 10000, y: Math.round(p.y * 10000) / 10000 }); sel = arr.i; desenhar(); }
  });
  svg.addEventListener('pointerup', e => {
    if (!arr) return;
    const a = arr; arr = null;
    if (a.mexeu) { if (a.alca || a.i >= 0) onChange(modelo); return; }
    if (a.i >= 0) { sel = sel === a.i ? -1 : a.i; desenhar(); return; }
    if (a.alca) return;
    const p = ponto(e);
    modelo.furos.push({ id: novoId(), x: Math.round(p.x * 10000) / 10000, y: Math.round(p.y * 10000) / 10000, s: 0.9 });
    sel = modelo.furos.length - 1;
    mudou();
  });
  svg.addEventListener('pointercancel', () => (arr = null));
  tools.querySelector('[data-tam]').addEventListener('input', e => { if (sel >= 0) { modelo.furos[sel].s = Number(e.target.value); mudou(); } });
  tools.querySelector('[data-apagar]').addEventListener('click', () => { if (sel >= 0) { modelo.furos.splice(sel, 1); sel = -1; mudou(); } });
  tools.querySelector('[data-ver]').addEventListener('click', e => { ver = !ver; e.currentTarget.setAttribute('aria-pressed', String(ver)); desenhar(); });
  desenhar();
  return { destruir() { container.innerHTML = ''; } };
}
