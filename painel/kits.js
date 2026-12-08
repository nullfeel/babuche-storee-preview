// Kits prontos (aba Loja): a dona escolhe modelo, cor e a lista de botons; o kit aparece no montador do site.
import { calcularPedido } from '../preco.js';
import { parDoKit, botonsDoKit } from '../kits.js';
import { listaDe, comLista } from '../carrinho.js';
import { maxBotons } from '../catalogo.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number(v) % 1 ? 2 : 0 });

const sheet = $('#kitSheet'), form = $('#kitForm');
let c, ek = null, par = null;
const pinsAtivos = () => c.dados().pins.filter(p => p.ativo);
const mapaPins = () => Object.fromEntries(pinsAtivos().map(p => [p.id, { nome: p.nome, tipo: p.tipo, price: c.S.precoDe(p, c.dados().precos) }]));
const modelos = () => c.dados().modelos;
const modelo = () => modelos().find(m => m.id === par.modelo);
const preco = p => calcularPedido([p], { modelos: Object.fromEntries(modelos().map(m => [m.id, m])), pins: mapaPins(), precoLetra: c.dados().precos.letra ?? 5, combos: [] }).total;
// foto da cor do kit (ou a do modelo)
const fotoDoPar = p => { const m = modelos().find(x => x.id === p.modelo), cor = m?.cores?.find(x => x.nome === p.cor); return c.S.fotoUrl(cor?.foto || m?.foto); };

export function renderKits() {
  if (!c) return;
  const d = c.dados(), lista = d.loja.kits;
  $('#kitN').textContent = lista.length || '';
  $('#kitList').innerHTML = lista.length ? lista.map(k => {
    const p = parDoKit(k, d.modelos, mapaPins());
    return `<li class="combo-row combo-row--foto"><label class="switch"><input type="checkbox" data-ativo="${esc(k.id)}" ${k.ativo ? 'checked' : ''} aria-label="Mostrar ${esc(k.nome)} no site"><span></span></label>
      <button type="button" class="combo-row__nome" data-edit="${esc(k.id)}">${esc(k.nome)}<small>${p ? `${esc(d.modelos.find(m => m.id === p.modelo).nome)} ${esc(p.cor.toLowerCase())} · ${listaDe(p.botons).length} botons · ${brl(preco(p))}` : 'Não aparece: o modelo ou os botons saíram do site'}</small></button>
      ${p ? `<img class="kit-mini" src="${esc(fotoDoPar(p))}" alt="" loading="lazy">` : ''}</li>`;
  }).join('') : '<li class="empty">Nenhum kit ainda. Monte o primeiro em “Novo”.</li>';
  $$('#kitList [data-ativo]').forEach(i => i.addEventListener('change', () => salvar(lista.map(k => (k.id === i.dataset.ativo ? { ...k, ativo: i.checked } : k)), i.checked ? 'Kit no site.' : 'Kit escondido.')));
  $$('#kitList [data-edit]').forEach(b => b.addEventListener('click', () => abrir(lista.find(k => k.id === b.dataset.edit))));
}
async function salvar(kits, aviso) {
  c.busy('Salvando…');
  try { await c.salvarLoja({ kits }); c.busy(); renderKits(); c.toast(aviso); return true; }
  catch (e) { renderKits(); c.fail(e, 'salvar o kit'); return false; }
}

function abrir(k = null) {
  const ms = modelos();
  if (!ms.length) { c.toast('Primeiro cadastre um modelo.'); return; }
  ek = k ? { ...k } : { id: 'k-' + Math.random().toString(36).slice(2, 8), nome: '', ativo: true };
  // ao editar, modelo escondido também abre
  par = (k && parDoKit(k, ms.map(m => ({ ...m, ativo: true })), mapaPins())) || { modelo: ms[0].id, cor: ms[0].cores?.[0]?.nome ?? '', tamanho: '', botons: {} };
  $('#kitTitle').textContent = k ? 'Editar kit' : 'Novo kit';
  form.nome.value = ek.nome; form.ativo.checked = ek.ativo !== false; $('#kitLetra').value = '';
  form.modelo.innerHTML = ms.map(m => `<option value="${esc(m.id)}">${esc(m.nome)}</option>`).join(''); form.modelo.value = par.modelo;
  $('#apagarKit').hidden = !k;
  $('#kitPins').innerHTML = pinsAtivos().map(p => `<button type="button" data-pin="${esc(p.id)}" aria-label="Pôr ${esc(p.nome)}"><img src="${esc(c.S.fotoUrl(p.foto))}" alt="" loading="lazy"></button>`).join('');
  $$('#kitPins [data-pin]').forEach(b => b.addEventListener('click', () => por({ kind: 'pin', id: b.dataset.pin })));
  pintar(); sheet.showModal();
}
// põe no fim da lista, até o limite do modelo
function por(b) {
  const l = listaDe(par.botons), max = maxBotons(modelo());
  if (l.length >= max) { c.toast(`Neste modelo cabem até ${max} botons.`); return; }
  par.botons = comLista([...l, b]); pintar();
}
function pintar() {
  const m = modelo(), pins = c.dados().pins;
  $('#kitCores').innerHTML = (m.cores || []).map(x => `<button type="button" class="chip" data-cor="${esc(x.nome)}" aria-pressed="${x.nome === par.cor}"><i style="background:${esc(x.hex)}"></i>${esc(x.nome)}</button>`).join('');
  $$('#kitCores .chip').forEach(b => b.addEventListener('click', () => { par.cor = b.dataset.cor; pintar(); }));
  $('#kitFoto').src = fotoDoPar(par);
  const l = listaDe(par.botons);
  $('#kitEscolhidos').innerHTML = l.map((b, k) => `<li>${b.kind === 'letter' ? `<i>${esc(b.char)}</i>` : `<img src="${esc(c.S.fotoUrl(pins.find(x => x.id === b.id)?.foto))}" alt="">`}<button type="button" data-tirar="${k}" aria-label="Tirar">×</button></li>`).join('');
  $$('#kitEscolhidos [data-tirar]').forEach(b => b.addEventListener('click', () => { const x = listaDe(par.botons); x.splice(+b.dataset.tirar, 1); par.botons = comLista(x); pintar(); }));
  $('#kitPreco').textContent = l.length ? `${l.length} de ${maxBotons(m)} botons. A cliente vê ${brl(preco(par))}.` : 'Toque nos botons que vão no kit.';
}

// ctx: { S, toast, busy, fail, dados, salvarLoja }
export function iniciarKits(ctx) {
  c = ctx;
  $('#newKit').addEventListener('click', () => abrir());
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  form.modelo.addEventListener('change', () => {
    const m = modelos().find(x => x.id === form.modelo.value);
    par.modelo = m.id; if (!m.cores?.some(x => x.nome === par.cor)) par.cor = m.cores?.[0]?.nome ?? '';
    par.botons = comLista(listaDe(par.botons).slice(0, maxBotons(m)));
    pintar();
  });
  const porLetra = () => { const l = $('#kitLetra').value.trim().toUpperCase(); if (!/^[A-ZÀ-Ú0-9]$/.test(l)) { c.toast('Escreva uma letra.'); $('#kitLetra').focus(); return; } por({ kind: 'letter', char: l }); $('#kitLetra').value = ''; };
  $('#kitPorLetra').addEventListener('click', porLetra);
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input:not([type=checkbox])')) { e.preventDefault(); if (e.target.id === 'kitLetra') porLetra(); else e.target.blur(); } });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const nome = form.nome.value.trim(), m = modelo();
    if (!nome) { c.toast('Dê um nome ao kit.'); form.nome.focus(); return; }
    if (!listaDe(par.botons).length) { c.toast('Coloque pelo menos um boton.'); return; }
    const k = { id: ek.id, nome, modelo: m.id, cor: par.cor, botons: botonsDoKit(par.botons), ativo: form.ativo.checked };
    const l = [...c.dados().loja.kits], i = l.findIndex(x => x.id === k.id);
    if (i >= 0) l[i] = k; else l.push(k);
    if (await salvar(l, k.ativo ? 'Kit salvo.' : 'Kit salvo, escondido do site.')) sheet.close();
  });
  $('#apagarKit').addEventListener('click', async () => { if (confirm(`Apagar o kit “${ek.nome}”?`) && await salvar(c.dados().loja.kits.filter(x => x.id !== ek.id), 'Kit apagado.')) sheet.close(); });
}
