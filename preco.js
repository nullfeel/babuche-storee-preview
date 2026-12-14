// Preço do pedido: babuche de cada par + botons + letras, com os combos da loja aplicados do jeito mais barato.
import { novosExtras } from './avulsos.js';
// só o que é da própria tabela (um id "constructor" vindo de link não acha nada no protótipo)
const de = (o, id) => (o && Object.hasOwn(o, id) ? o[id] : undefined);
export const GRADES = {
  Infantil: ['21/22', '23/24', '25/26', '27/28', '29/30', '31/32', '33/34'],
  Adulto: ['35/36', '37/38', '39/40', '41/42', '43/44'],
};

// numerações mudadas no painel
export function definirGrades(g) { for (const k of Object.keys(GRADES)) if (g?.[k]?.length) GRADES[k] = g[k]; }

export function precoBabuche(modelo, tamanho) {
  const infantil = GRADES.Infantil.includes(tamanho);
  return infantil && typeof modelo.precoInfantil === 'number' ? modelo.precoInfantil : modelo.preco;
}

const permutacoes = a => (a.length <= 1 ? [a] : a.flatMap((x, i) => permutacoes([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])));

// aplica os combos na ordem dada; cada item entra em um combo só, os mais caros primeiro
function aplicar(ordem, itens) {
  const livre = new Set(itens.map((_, k) => k));
  const usados = [];
  let desconto = 0;
  for (const c of ordem) {
    const eleg = [...livre].filter(k => itens[k].tipo === c.tipo && (c.alvo === 'todos' || itens[k].alvo === c.alvo)).sort((a, b) => itens[b].valor - itens[a].valor);
    let vezes = 0, d = 0;
    while (eleg.length >= c.qtd) {
      const grupo = eleg.slice(0, c.qtd);
      const soma = grupo.reduce((s, k) => s + itens[k].valor, 0);
      if (soma <= c.preco) break;
      grupo.forEach(k => livre.delete(k)); eleg.splice(0, c.qtd);
      vezes++; d += soma - c.preco;
    }
    if (vezes) { usados.push({ nome: c.nome, vezes, desconto: d }); desconto += d; }
  }
  return { usados, desconto };
}

export function calcularPedido(pares, ctx, extras = novosExtras()) {
  const itens = [];
  const linhas = pares.map(p => {
    const modelo = de(ctx.modelos, p.modelo);
    const babuche = modelo ? precoBabuche(modelo, p.tamanho) : 0;
    itens.push({ tipo: 'pares', alvo: p.modelo, valor: babuche });
    const cont = new Map(); const letras = [];
    for (const b of Object.values(p.botons || {})) {
      if (b.kind === 'letter') { letras.push(b.char); itens.push({ tipo: 'botons', alvo: 'letra', valor: ctx.precoLetra }); }
      else if (de(ctx.pins, b.id)) { const pin = ctx.pins[b.id]; cont.set(b.id, (cont.get(b.id) || 0) + 1); itens.push({ tipo: 'botons', alvo: pin.tipo, valor: pin.price }); }
    }
    const botons = [...cont].map(([id, n]) => ({ nome: ctx.pins[id].nome, tipo: ctx.pins[id].tipo, n, price: ctx.pins[id].price }));
    const subtotal = babuche + botons.reduce((s, b) => s + b.n * b.price, 0) + letras.length * ctx.precoLetra;
    return { babuche, botons, letras, precoLetra: ctx.precoLetra, subtotal };
  });
  const avulsos = [];
  for (const [id, n] of Object.entries(extras?.botons || {})) {
    const pin = de(ctx.pins, id);
    if (!pin || !(n > 0)) continue;
    avulsos.push({ id, nome: pin.nome, tipo: pin.tipo, n, price: pin.price });
    for (let i = 0; i < n; i++) itens.push({ tipo: 'botons', alvo: pin.tipo, valor: pin.price });
  }
  const kits = [];
  for (const [id, n] of Object.entries(extras?.kits || {})) {
    const k = de(ctx.kits, id);
    if (k && n > 0) kits.push({ id, nome: k.nome, qtd: k.qtd, n, preco: k.preco });
  }
  const extrasSubtotal = avulsos.reduce((s, a) => s + a.n * a.price, 0) + kits.reduce((s, k) => s + k.n * k.preco, 0);
  const subtotal = linhas.reduce((s, l) => s + l.subtotal, 0) + extrasSubtotal;
  const ativos = (ctx.combos || []).filter(c => c.ativo && c.qtd > 0);
  const ordens = ativos.length <= 6 ? permutacoes(ativos) : [ativos];
  let melhor = { usados: [], desconto: 0 };
  for (const o of ordens) { const r = aplicar(o, itens); if (r.desconto > melhor.desconto) melhor = r; }
  return { linhas, avulsos, kits, extrasSubtotal, combos: melhor.usados, economia: melhor.desconto, subtotal, total: subtotal - melhor.desconto };
}

const avulsosComoBotons = (extras, ctx) => Object.entries(extras?.botons || {}).filter(([id]) => de(ctx.pins, id)).flatMap(([id, n]) => Array.from({ length: Math.max(0, n) }, () => ({ kind: 'pin', id })));

// combos ligados em que falta só 1 item, e levar esse item ativa mais um desconto
export function faltaPraCombo(pares, ctx, extras = novosExtras()) {
  const atual = calcularPedido(pares, ctx, extras).economia;
  return (ctx.combos || []).filter(c => c.ativo && c.qtd > 1).flatMap(c => {
    const serve = x => c.alvo === 'todos' || x === c.alvo;
    const eleg = c.tipo === 'pares'
      ? pares.filter(p => serve(p.modelo)).map(p => p.modelo)
      : [...pares.flatMap(p => Object.values(p.botons || {})), ...avulsosComoBotons(extras, ctx)].filter(b => serve(b.kind === 'letter' ? 'letra' : de(ctx.pins, b.id)?.tipo));
    if (eleg.length % c.qtd !== c.qtd - 1) return [];
    const extra = c.tipo === 'pares' ? { modelo: eleg[0], cor: '', tamanho: '', botons: {} } : { modelo: '', cor: '', tamanho: '', botons: { 0: eleg[0] } };
    const ganho = calcularPedido([...pares, extra], ctx, extras).economia - atual;
    return ganho > 0 ? [{ combo: c, ganho }] : [];
  });
}

// frase do combo pra mostrar no site e no painel: "3 pares de Tradicional por R$ 100"
export const ALVO_BOTON = { todos: 'Qualquer boton', emb: 'Emborrachados', '3d': 'Botons 3D', ouro: 'Dourados e strass', letra: 'Letras' };
export const reais = v => 'R$ ' + (Number(v) % 1 ? Number(v).toFixed(2).replace('.', ',') : String(Number(v || 0)));
export function descreverCombo(c, modelos = []) {
  const oque = c.tipo === 'pares'
    ? (c.alvo === 'todos' ? 'pares de qualquer modelo' : `pares de ${modelos.find(m => m.id === c.alvo)?.nome || c.alvo}`)
    : (ALVO_BOTON[c.alvo] || c.alvo).toLowerCase();
  return `${c.qtd} ${oque} por ${reais(c.preco)}`;
}
