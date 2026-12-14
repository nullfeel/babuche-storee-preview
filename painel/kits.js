// Kits de botons (aba Loja), guardados em ajustes.loja.kitsBotons: { id, nome, foto, qtd, preco, descricao, ativo, ordem }.
import { kitsDoSite } from '../avulsos.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number(v) % 1 ? 2 : 0 }).replace(/\s/g, ' ');
const botons = n => `${n} ${n === 1 ? 'boton' : 'botons'}`;

const sheet = $('#kitSheet'), form = $('#kitForm');
let c, ek = null;
const lista = () => c.dados().loja.kitsBotons || [];

export function renderKits() {
  if (!c) return;
  const l = lista(), noSite = kitsDoSite(c.dados().loja).length;
  $('#kitN').textContent = l.length || '';
  $('#kitNoSite').textContent = l.length ? `${noSite} ${noSite === 1 ? 'aparece' : 'aparecem'} no site.` : '';
  $('#kitList').innerHTML = l.length ? l.map(k => `<li class="combo-row combo-row--foto"><label class="switch"><input type="checkbox" data-ativo="${esc(k.id)}" ${k.ativo ? 'checked' : ''} aria-label="Mostrar ${esc(k.nome)} no site"><span></span></label>
      <button type="button" class="combo-row__nome" data-edit="${esc(k.id)}">${esc(k.nome)}<small>${botons(k.qtd)} · <span class="nw">${brl(k.preco)}</span></small></button>
      ${k.foto ? `<img class="kit-mini" src="${esc(c.S.fotoUrl(k.foto))}" alt="" loading="lazy">` : ''}</li>`).join('')
    : '<li class="empty">Nenhum kit ainda. Cadastre o primeiro em “Novo”.</li>';
  $$('#kitList [data-ativo]').forEach(i => i.addEventListener('change', () => salvar(l.map(k => (k.id === i.dataset.ativo ? { ...k, ativo: i.checked } : k)), i.checked ? 'Kit no site.' : 'Kit escondido.')));
  $$('#kitList [data-edit]').forEach(b => b.addEventListener('click', () => abrir(l.find(k => k.id === b.dataset.edit))));
}
async function salvar(kitsBotons, aviso) {
  c.busy('Salvando…');
  try { await c.salvarLoja({ kitsBotons }); c.busy(); renderKits(); c.toast(aviso); return true; }
  catch (e) { renderKits(); c.fail(e, 'salvar o kit'); return false; }
}
function mostrarFoto() {
  const url = ek._url || (ek.foto && c.S.fotoUrl(ek.foto));
  $('#kitPrevia').hidden = !url;
  if (url) $('#kitPrevia').src = url;
  $('#kitFotoTxt').textContent = url ? 'Trocar a foto do kit' : 'Foto do kit';
}
function abrir(k = null) {
  ek = k ? { ...k } : { id: 'kb-' + Math.random().toString(36).slice(2, 8), foto: '', ativo: true, ordem: lista().length };
  $('#kitTitle').textContent = k ? 'Editar kit' : 'Novo kit';
  form.nome.value = k?.nome || ''; form.qtd.value = k?.qtd ?? ''; form.preco.value = k?.preco ?? ''; form.descricao.value = k?.descricao || '';
  form.ativo.checked = ek.ativo !== false; $('#kitErr').textContent = ''; $('#apagarKit').hidden = !k;
  mostrarFoto(); sheet.showModal();
}

// ctx: { S, toast, busy, fail, dados, salvarLoja, prepararFoto }
export function iniciarKits(ctx) {
  c = ctx;
  $('#newKit').addEventListener('click', () => abrir());
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  $('#kitFotoIn').addEventListener('change', async e => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    c.busy('Preparando a foto…');
    try { const r = await c.prepararFoto(f); ek._blob = r.blob; ek._url = URL.createObjectURL(r.blob); $('#kitErr').textContent = ''; mostrarFoto(); c.busy(); }
    catch (err) { c.fail(err, 'abrir essa foto'); }
  });
  form.addEventListener('input', () => { $('#kitErr').textContent = ''; });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const nome = form.nome.value.trim(), qtd = Math.floor(Number(form.qtd.value)), preco = Number(String(form.preco.value).replace(',', '.'));
    const erro = !(ek._blob || ek.foto) ? ['Coloque a foto do kit.'] : !nome ? ['Dê um nome pro kit.', form.nome]
      : !(qtd >= 1) ? ['Quantos botons vêm no kit?', form.qtd] : !(preco > 0) ? ['Coloque o preço do kit.', form.preco] : null;
    $('#kitErr').textContent = erro ? erro[0] : '';
    if (erro) { erro[1]?.focus(); return; }
    try { if (ek._blob) { c.busy('Salvando…'); ek.foto = await c.S.uploadFoto(ek._blob, 'kits'); delete ek._blob; } }
    catch (err) { c.fail(err, 'subir a foto'); return; }
    const k = { id: ek.id, nome, foto: ek.foto, qtd, preco, descricao: form.descricao.value.trim(), ativo: form.ativo.checked, ordem: ek.ordem ?? lista().length };
    const l = [...lista()], i = l.findIndex(x => x.id === k.id);
    if (i >= 0) l[i] = k; else l.push(k);
    if (await salvar(l, k.ativo ? 'Kit salvo.' : 'Kit salvo, escondido do site.')) sheet.close();
  });
  $('#apagarKit').addEventListener('click', async () => { if (confirm(`Apagar o kit “${ek.nome}”?`) && await salvar(lista().filter(x => x.id !== ek.id), 'Kit apagado.')) sheet.close(); });
}
