// Pares do pedido: botons em lista (a loja monta do jeito dela), link do pedido (v4; abre ainda os v3, v2 e v1 antigos) e limpeza contra o catálogo.
import { GRADES } from './preco.js';
import { maxBotons } from './catalogo.js';

// os botons de um par ficam em { 0: item, 1: item, … }
export const listaDe = botons => Object.keys(botons || {}).map(Number).sort((a, b) => a - b).map(k => botons[k]);
export const comLista = l => Object.fromEntries(l.map((b, k) => [k, b]));

// ordem em que o desenho antigo (14 furos por pé) enchia os furos; serve para abrir links v1
export const LEGADO_ORDEM = [3, 6, 7, 10, 2, 4, 5, 8, 9, 11, 0, 1, 12, 13];

export const ladoDe = (furo, divisa) => (furo.x < divisa ? 0 : 1);

// cada pé começa pelo centro e segue sempre pro furo mais longe dos já usados, pra não amontoar; depois intercala esquerdo, direito, esquerdo…
export function ordemFuros(furos, divisa) {
  const lados = [0, 1].map(l => {
    const ids = furos.map((f, i) => i).filter(i => ladoDe(furos[i], divisa) === l);
    if (!ids.length) return [];
    const cx = ids.reduce((s, i) => s + furos[i].x, 0) / ids.length;
    const cy = ids.reduce((s, i) => s + furos[i].y, 0) / ids.length;
    const d = i => Math.hypot(furos[i].x - cx, (furos[i].y - cy) * 1.15);
    const longe = (i, j) => Math.hypot(furos[i].x - furos[j].x, (furos[i].y - furos[j].y) / 1.6);
    const resto = ids.sort((a, b) => d(a) - d(b)), fila = [resto.shift()];
    while (resto.length) {
      const folga = resto.map(i => Math.min(...fila.map(j => longe(i, j))));
      fila.push(resto.splice(folga.indexOf(Math.max(...folga)), 1)[0]);
    }
    return fila;
  });
  const out = [];
  for (let k = 0; k < Math.max(lados[0].length, lados[1].length); k++) for (const l of lados) if (k < l.length) out.push(l[k]);
  return out;
}

export const novoPar = (modelo, cor) => ({ modelo, cor, tamanho: '', botons: {} });

const enc = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = t => JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/')))));
const itemDe = v => (String(v).startsWith('#') ? { kind: 'letter', char: String(v).slice(1, 2) } : { kind: 'pin', id: String(v) });
const valorDe = b => (b.kind === 'letter' ? '#' + b.char : b.id);

// links v2 guardavam o furo de cada boton (pelo id do furo, ou pela posição)
const furosDe = (cat, modelo) => cat?.modelos?.find(m => m.id === modelo)?.furos || [];
export function codificar(pedido) {
  const ex = o => Object.entries(o || {});
  return enc({ v: 4, a: pedido.atual, i: pedido.pares.map(p => [p.modelo, p.cor, p.tamanho, listaDe(p.botons).map(valorDe)]), b: ex(pedido.extras?.botons), k: ex(pedido.extras?.kits) });
}

// link antigo: um par repetido q vezes, no modelo Tradicional, cor pelo índice das 8 cores de antes
function deV1(d, cat) {
  const m = cat.modelos.find(x => x.id === 'tradicional') || cat.modelos.find(x => x.ativo) || cat.modelos[0];
  if (!m) return null;
  const ordem = ordemFuros(m.furos || [], m.divisa ?? 0.5);
  const porLado = [0, 1].map(l => ordem.filter(i => ladoDe(m.furos[i], m.divisa ?? 0.5) === l));
  const botons = {};
  [0, 1].forEach(l => {
    d.p.filter(([k]) => String(k).startsWith(l + '-'))
      .sort((a, b) => LEGADO_ORDEM.indexOf(+String(a[0]).split('-')[1]) - LEGADO_ORDEM.indexOf(+String(b[0]).split('-')[1]))
      .forEach(([, v], n) => { if (n < porLado[l].length) botons[porLado[l][n]] = itemDe(v); });
  });
  const cor = m.cores?.[d.c]?.nome ?? m.cores?.[0]?.nome ?? '';
  const q = Math.max(1, Math.min(6, d.q || 1));
  const s = Array.isArray(d.s) ? d.s : [];
  return { pares: [...Array(q).keys()].map(i => ({ modelo: m.id, cor, tamanho: s[i] || '', botons: comLista(listaDe(botons)) })), atual: 0 };
}

const mapaDe = l => Object.fromEntries((Array.isArray(l) ? l : []).filter(e => Array.isArray(e) && e.length === 2));

export function decodificar(texto, cat) {
  let d;
  try { d = dec(texto); } catch { return null; }
  if (d && Array.isArray(d.p)) return deV1(d, cat);
  if (!d || ![2, 3, 4].includes(d.v) || !Array.isArray(d.i)) return null;
  return {
    pares: d.i.map(([modelo, cor, tamanho, bs]) => {
      if (d.v >= 3) return { modelo, cor, tamanho: tamanho || '', botons: comLista((bs || []).map(itemDe)) };
      // v2: cada boton num furo; vira lista na ordem dos furos
      const furos = furosDe(cat, modelo);
      const idx = f => (typeof f === 'string' ? furos.findIndex(x => x.id === f) : f);
      const porFuro = Object.fromEntries((bs || []).map(([f, v]) => [idx(f), itemDe(v)]).filter(([k]) => k >= 0));
      return { modelo, cor, tamanho: tamanho || '', botons: comLista(listaDe(porFuro)) };
    }),
    atual: d.a || 0,
    extras: { botons: mapaDe(d.b), kits: mapaDe(d.k) },
  };
}

export function limpar(pedido, cat) {
  const modelos = new Map(cat.modelos.filter(m => m.ativo).map(m => [m.id, m]));
  const pares = (pedido?.pares || []).filter(p => modelos.has(p.modelo)).map(p => {
    const m = modelos.get(p.modelo);
    const cor = m.cores?.some(c => c.nome === p.cor) ? p.cor : (m.cores?.[0]?.nome ?? '');
    const botons = comLista(listaDe(p.botons).filter(b => b && (b.kind === 'letter' || Object.hasOwn(cat.pins, b.id))).slice(0, maxBotons(m)));
    const t = p.tamanho || '';
    const tamanho = t && t !== '?' && (m.esgotados?.includes(t) || (m.grades?.length && !m.grades.some(g => GRADES[g]?.includes(t)))) ? '' : t;
    return { modelo: p.modelo, cor, tamanho, botons };
  });
  if (!pares.length) {
    const m = [...modelos.values()][0];
    if (m) pares.push(novoPar(m.id, m.cores?.[0]?.nome ?? ''));
  }
  // quantidades inteiras de 1 a 99; o que saiu do catálogo ou da loja cai fora
  const qtds = (o, existe) => Object.fromEntries(Object.entries(o || {}).filter(([id]) => existe(id))
    .map(([id, n]) => [id, Math.min(99, Math.floor(+n))]).filter(([, n]) => n >= 1));
  const extras = { botons: qtds(pedido?.extras?.botons, id => Object.hasOwn(cat.pins, id)), kits: qtds(pedido?.extras?.kits, id => !!cat.kits && Object.hasOwn(cat.kits, id)) };
  return { pares, atual: Math.max(0, Math.min(pares.length - 1, pedido?.atual || 0)), extras };
}
