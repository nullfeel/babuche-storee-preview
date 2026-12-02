// Palco do montador com a foto do modelo: foto tingida na cor escolhida (ou a foto daquela cor) e os furos em coordenadas do SVG.
import { fotoUrl } from './store.js';
import { ladoDe } from './carrinho.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent?.appendChild(n); return n; };
export const RAIO = 0.042; // raio do boton = 4,2% da largura da foto × escala do furo

// filtro de tinta: tons de cinza da foto × cor; o piso de 0.34 evita que cores escuras virem silhueta
// um filtro por svg: com dois palcos na página (topo e montador) cada um guarda a sua cor
let conta = 0;
function filtroTinta(svg) {
  let f = svg.querySelector('filter[data-tinta]');
  if (f) return f;
  const defs = svg.querySelector('defs') || el('defs', {}, svg);
  f = el('filter', { id: conta++ ? `tinta-${conta}` : 'tinta', 'data-tinta': '', 'color-interpolation-filters': 'sRGB', x: '0', y: '0', width: '100%', height: '100%' }, defs);
  el('feColorMatrix', { in: 'SourceGraphic', type: 'saturate', values: '0', result: 'cinza' }, f);
  const t = el('feComponentTransfer', { in: 'cinza', result: 'luz' }, f);
  for (const c of ['R', 'G', 'B']) el(`feFunc${c}`, { type: 'linear', slope: '.7', intercept: '.34' }, t);
  el('feFlood', { 'flood-color': '#fff', result: 'cor' }, f);
  el('feBlend', { in: 'luz', in2: 'cor', mode: 'multiply', result: 'pint' }, f);
  el('feComposite', { in: 'pint', in2: 'SourceAlpha', operator: 'in' }, f);
  return f;
}

export function montarPalco(svg, modelo, cor) {
  if (!modelo?.foto) return null;
  const [, , VW, VH] = svg.getAttribute('viewBox').split(/\s+/).map(Number);
  const a = modelo.aspecto || 1.6;
  let w = VW - 16, h = w / a;
  if (h > VH - 16) { h = VH - 16; w = h * a; }
  const x = (VW - w) / 2, y = (VH - h) / 2;
  const g = el('g', { class: 'palco' }, svg.querySelector('#shoes') || svg);
  const img = el('image', { x, y, width: w, height: h, preserveAspectRatio: 'none' }, g);
  const filtro = filtroTinta(svg);

  function setCor(c) {
    if (c?.foto) { img.setAttribute('href', fotoUrl(c.foto)); img.removeAttribute('filter'); return; }
    img.setAttribute('href', fotoUrl(modelo.foto));
    if (modelo.tingir !== false && c?.hex) { filtro.querySelector('feFlood').setAttribute('flood-color', c.hex); img.setAttribute('filter', `url(#${filtro.id})`); }
    else img.removeAttribute('filter');
  }
  setCor(cor);

  const divisa = modelo.divisa ?? 0.5;
  const furos = (modelo.furos || []).map((f, i) => ({ i, x: x + f.x * w, y: y + f.y * h, r: RAIO * w * (f.s || 1), lado: ladoDe(f, divisa) }));
  return { furos, g, setCor, destruir: () => g.remove() };
}
