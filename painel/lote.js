// Selecionar vários botons ou fotos e mostrar, esconder, mudar o preço ou apagar de uma vez.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const GRADE = { pins: '#pinGrid', posts: '#postGrid' };
export const lote = { kind: null, ids: new Set() };
let c;

export function pintarLote() {
  const n = lote.ids.size;
  $('#lote').hidden = !lote.kind;
  document.body.classList.toggle('em-lote', !!lote.kind);
  $('#loteN').textContent = n ? `${n} ${n === 1 ? 'selecionado' : 'selecionados'}` : 'Toque nos itens';
  $$('#lote [data-lote]').forEach(b => (b.disabled = !n));
  $$('[data-selecionar]').forEach(b => { const on = b.dataset.selecionar === lote.kind; b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Cancelar' : 'Selecionar'; });
  for (const k in GRADE) $$(`${GRADE[k]} .card`).forEach(x => { if (k === lote.kind) x.setAttribute('aria-pressed', String(lote.ids.has(x.dataset.id))); else x.removeAttribute('aria-pressed'); });
}
export function sairLote() { lote.kind = null; lote.ids.clear(); pintarLote(); }
// true = o toque foi pra seleção, não abre o editor
export function tocou(kind, id) {
  if (lote.kind !== kind) return false;
  if (!lote.ids.delete(id)) lote.ids.add(id);
  pintarLote();
  return true;
}

export function iniciarLote(ctx) {
  c = ctx;
  $$('[data-selecionar]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.selecionar, on = lote.kind === k; lote.ids.clear(); lote.kind = on ? null : k; pintarLote(); }));
  $('#loteTudo').addEventListener('click', () => {
    const ids = $$(`${GRADE[lote.kind]} .card`).map(x => x.dataset.id), todos = ids.every(i => lote.ids.has(i));
    ids.forEach(i => (todos ? lote.ids.delete(i) : lote.ids.add(i))); pintarLote();
  });
  const aplicar = async (muda, ok) => {
    const k = lote.kind, itens = c.dados()[k].filter(x => lote.ids.has(String(x.id))).map(x => ({ ...x, ...muda }));
    c.busy('Salvando…');
    try { await c.S.saveMany(k, itens); sairLote(); await c.load(); c.toast(`${itens.length} ${ok}`); } catch (e) { c.fail(e, 'mudar esses itens'); }
  };
  const acoes = {
    mostrar: () => aplicar({ ativo: true }, 'no site.'),
    esconder: () => aplicar({ ativo: false }, 'fora do site.'),
    preco: () => { $('#lotePreco').value = ''; $('#lotePrecoDlg').showModal(); },
    apagar: async () => {
      const k = lote.kind, itens = c.dados()[k].filter(x => lote.ids.has(String(x.id)));
      if (!confirm(`Apagar ${itens.length} ${itens.length === 1 ? 'item' : 'itens'}? Não dá pra desfazer.`)) return;
      c.busy('Apagando…');
      try { for (const x of itens) await c.S.deleteItem(k, x); sairLote(); await c.load(); c.toast('Apagado.'); }
      catch (e) { sairLote(); await c.load(); c.fail(e, 'apagar tudo'); }
    },
  };
  $$('#lote [data-lote]').forEach(b => b.addEventListener('click', () => acoes[b.dataset.lote]()));
  $('#lotePrecoForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#lotePreco').value;
    if (v !== '' && !(Number(v) >= 0)) { c.toast('Confira o preço.'); return; }
    $('#lotePrecoDlg').close();
    aplicar({ preco: v === '' ? null : Number(v) }, 'com preço novo.');
  });
}
