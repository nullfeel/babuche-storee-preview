// Kits prontos (aba Loja): a dona escolhe modelo e cor, toca no furo e no boton, e o kit aparece no montador do site.
import { montarPalco } from '../palco-foto.js';
import { ordemFuros } from '../carrinho.js';
import { calcularPedido } from '../preco.js';
import { escalas } from '../arrumar.js';
import { parDoKit, botonsDoKit } from '../kits.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number(v) % 1 ? 2 : 0 });
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, at, pai) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); pai.append(n); return n; };

const sheet = $('#kitSheet'), form = $('#kitForm');
let c, ek = null, par = null, sel = null, palco = null;
const pinsAtivos = () => c.dados().pins.filter(p => p.ativo);
const mapaPins = () => Object.fromEntries(pinsAtivos().map(p => [p.id, { nome: p.nome, tipo: p.tipo, price: c.S.precoDe(p, c.dados().precos) }]));
const modelos = () => c.dados().modelos.filter(m => m.foto && m.furos?.length);
const modelo = () => c.dados().modelos.find(m => m.id === par.modelo);
const preco = p => calcularPedido([p], { modelos: Object.fromEntries(c.dados().modelos.map(m => [m.id, m])), pins: mapaPins(), precoLetra: c.dados().precos.letra ?? 5, combos: [] }).total;

function desenhar(svg, p, furoSel = null, marcar = false) {
  const m = c.dados().modelos.find(x => x.id === p.modelo);
  svg.innerHTML = '';
  const pl = montarPalco(svg, m, m.cores?.find(x => x.nome === p.cor) || m.cores?.[0]);
  if (!pl) return null;
  const pins = c.dados().pins;
  const es = escalas(pl.furos, Object.keys(p.botons).map(Number));
  pl.furos.forEach(f0 => {
    const f = { ...f0, r: f0.r * (es[f0.i] ?? 1) }, b = p.botons[f.i], g = el('g', { transform: `translate(${f.x} ${f.y})`, class: b ? 'kit-boton' : 'kit-furo' }, svg);
    if (b?.kind === 'letter') { el('circle', { r: f.r * .85, class: 'kit-letra' }, g); el('text', { y: f.r * .32, 'text-anchor': 'middle', 'font-size': f.r }, g).textContent = b.char; }
    else if (b) el('image', { href: c.S.fotoUrl(pins.find(x => x.id === b.id)?.foto), x: -f.r, y: -f.r, width: f.r * 2, height: f.r * 2 }, g);
    else if (marcar) el('circle', { r: 5 }, g);
    if (marcar && f.i === furoSel) el('circle', { r: f.r + 3, class: 'kit-sel' }, g);
  });
  return pl;
}

export function renderKits() {
  if (!c) return;
  const d = c.dados(), lista = d.loja.kits;
  $('#kitN').textContent = lista.length || '';
  $('#kitList').innerHTML = lista.length ? lista.map(k => {
    const p = parDoKit(k, d.modelos, mapaPins());
    return `<li class="combo-row combo-row--foto"><label class="switch"><input type="checkbox" data-ativo="${esc(k.id)}" ${k.ativo ? 'checked' : ''} aria-label="Mostrar ${esc(k.nome)} no site"><span></span></label>
      <button type="button" class="combo-row__nome" data-edit="${esc(k.id)}">${esc(k.nome)}<small>${p ? `${esc(d.modelos.find(m => m.id === p.modelo).nome)} ${esc(p.cor.toLowerCase())} · ${brl(preco(p))}` : 'Não aparece: o modelo ou os botons saíram do site'}</small></button>
      <svg viewBox="0 0 420 270" data-mini="${esc(k.id)}" aria-hidden="true"></svg></li>`;
  }).join('') : '<li class="empty">Nenhum kit ainda. Monte o primeiro em “Novo”.</li>';
  $$('#kitList [data-mini]').forEach(s => { const p = parDoKit(lista.find(k => k.id === s.dataset.mini), d.modelos, mapaPins()); if (p) desenhar(s, p); });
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
  if (!ms.length) { c.toast('Primeiro coloque a foto e os furos de um modelo.'); return; }
  ek = k ? { ...k } : { id: 'k-' + Math.random().toString(36).slice(2, 8), nome: '', ativo: true };
  // ao editar, modelo escondido também abre
  par = (k && parDoKit(k, c.dados().modelos.map(m => ({ ...m, ativo: true })), mapaPins())) || { modelo: ms[0].id, cor: ms[0].cores?.[0]?.nome ?? '', tamanho: '', botons: {} };
  if (!ms.some(m => m.id === par.modelo)) par = { modelo: ms[0].id, cor: ms[0].cores?.[0]?.nome ?? '', tamanho: '', botons: {} };
  $('#kitTitle').textContent = k ? 'Editar kit' : 'Novo kit';
  form.nome.value = ek.nome; form.ativo.checked = ek.ativo !== false; $('#kitLetra').value = '';
  form.modelo.innerHTML = ms.map(m => `<option value="${esc(m.id)}">${esc(m.nome)}</option>`).join(''); form.modelo.value = par.modelo;
  $('#apagarKit').hidden = !k;
  $('#kitPins').innerHTML = pinsAtivos().map(p => `<button type="button" data-pin="${esc(p.id)}" aria-label="Colocar ${esc(p.nome)}"><img src="${esc(c.S.fotoUrl(p.foto))}" alt="" loading="lazy"></button>`).join('');
  $$('#kitPins [data-pin]').forEach(b => b.addEventListener('click', () => por({ kind: 'pin', id: b.dataset.pin })));
  proximo(); pintar(); sheet.showModal();
}
const ordem = () => ordemFuros(modelo().furos, modelo().divisa ?? .5);
function proximo() { sel = ordem().find(i => !par.botons[i]) ?? null; }
// coloca no furo marcado (ou troca o boton que está nele) e já marca o próximo vazio
function por(b) {
  if (sel == null) { c.toast('Todos os furos estão ocupados. Toque num boton pra trocar.'); return; }
  par.botons[sel] = b; proximo(); pintar();
}
function pintar() {
  const m = modelo();
  $('#kitCores').innerHTML = (m.cores || []).map(x => `<button type="button" class="chip" data-cor="${esc(x.nome)}" aria-pressed="${x.nome === par.cor}"><i style="background:${esc(x.hex)}"></i>${esc(x.nome)}</button>`).join('');
  $$('#kitCores .chip').forEach(b => b.addEventListener('click', () => { par.cor = b.dataset.cor; pintar(); }));
  const svg = $('#kitPalco');
  svg.setAttribute('viewBox', `0 0 460 ${Math.round(444 / (m.aspecto || 1.6)) + 16}`);
  palco = desenhar(svg, par, sel, true);
  $('#kitTirar').hidden = sel == null || !par.botons[sel];
  const n = Object.keys(par.botons).length;
  $('#kitPreco').textContent = n ? `${n} ${n === 1 ? 'boton' : 'botons'}. A cliente vê ${brl(preco(par))}.` : 'Toque num boton: ele vai pro furo marcado.';
}

// ctx: { S, toast, busy, fail, dados, salvarLoja }
export function iniciarKits(ctx) {
  c = ctx;
  $('#newKit').addEventListener('click', () => abrir());
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  form.modelo.addEventListener('change', () => {
    const m = c.dados().modelos.find(x => x.id === form.modelo.value), antes = ordem().filter(i => par.botons[i]).map(i => par.botons[i]);
    par.modelo = m.id; if (!m.cores?.some(x => x.nome === par.cor)) par.cor = m.cores?.[0]?.nome ?? '';
    const o = ordem(); par.botons = Object.fromEntries(antes.slice(0, o.length).map((b, k) => [o[k], b]));
    proximo(); pintar();
  });
  $('#kitPalco').addEventListener('click', e => {
    const m = $('#kitPalco').getScreenCTM(); if (!m || !palco) return;
    let perto = null, dist = 26;
    palco.furos.forEach(f => { const p = new DOMPoint(f.x, f.y).matrixTransform(m), d = Math.hypot(p.x - e.clientX, p.y - e.clientY); if (d < dist) { dist = d; perto = f.i; } });
    if (perto != null) { sel = perto; pintar(); }
  });
  $('#kitTirar').addEventListener('click', () => { delete par.botons[sel]; pintar(); });
  const porLetra = () => { const l = $('#kitLetra').value.trim().toUpperCase(); if (!/^[A-ZÀ-Ú0-9]$/.test(l)) { c.toast('Escreva uma letra.'); $('#kitLetra').focus(); return; } por({ kind: 'letter', char: l }); $('#kitLetra').value = ''; };
  $('#kitPorLetra').addEventListener('click', porLetra);
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input:not([type=checkbox])')) { e.preventDefault(); if (e.target.id === 'kitLetra') porLetra(); else e.target.blur(); } });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const nome = form.nome.value.trim(), m = modelo();
    if (!nome) { c.toast('Dê um nome ao kit.'); form.nome.focus(); return; }
    if (!Object.keys(par.botons).length) { c.toast('Coloque pelo menos um boton.'); return; }
    const k = { id: ek.id, nome, modelo: m.id, cor: par.cor, botons: botonsDoKit(par.botons, m.furos), ativo: form.ativo.checked };
    const l = [...c.dados().loja.kits], i = l.findIndex(x => x.id === k.id);
    if (i >= 0) l[i] = k; else l.push(k);
    if (await salvar(l, k.ativo ? 'Kit salvo.' : 'Kit salvo, escondido do site.')) sheet.close();
  });
  $('#apagarKit').addEventListener('click', async () => { if (confirm(`Apagar o kit “${ek.nome}”?`) && await salvar(c.dados().loja.kits.filter(x => x.id !== ek.id), 'Kit apagado.')) sheet.close(); });
}
