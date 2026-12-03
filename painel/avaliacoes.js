// Avaliações de clientes (aba Loja), guardadas em ajustes.loja.avaliacoes: { id, nome, texto, foto, ativo }.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sheet = $('#avaSheet'), form = $('#avaForm');
let c, ea = null;

export function renderAvaliacoes() {
  if (!c) return;
  const l = c.dados().loja.avaliacoes;
  $('#avaN').textContent = l.length || '';
  $('#avaList').innerHTML = l.length ? l.map(a => `<li class="combo-row"><label class="switch"><input type="checkbox" data-ativo="${esc(a.id)}" ${a.ativo ? 'checked' : ''} aria-label="Mostrar a avaliação de ${esc(a.nome)}"><span></span></label><button type="button" class="combo-row__nome" data-edit="${esc(a.id)}">${esc(a.nome)}<small>${esc(a.texto.length > 80 ? a.texto.slice(0, 78) + '…' : a.texto)}</small></button></li>`).join('')
    : '<li class="empty">Nenhuma avaliação. A seção só aparece no site quando tiver uma.</li>';
  $$('#avaList [data-ativo]').forEach(i => i.addEventListener('change', () => salvar(l.map(a => (a.id === i.dataset.ativo ? { ...a, ativo: i.checked } : a)), i.checked ? 'Avaliação no site.' : 'Avaliação escondida.')));
  $$('#avaList [data-edit]').forEach(b => b.addEventListener('click', () => abrir(l.find(a => a.id === b.dataset.edit))));
}
async function salvar(avaliacoes, aviso) {
  c.busy('Salvando…');
  try { await c.salvarLoja({ avaliacoes }); c.busy(); renderAvaliacoes(); c.toast(aviso); return true; }
  catch (e) { renderAvaliacoes(); c.fail(e, 'salvar a avaliação'); return false; }
}
function mostrarFoto() {
  const url = ea._url || (ea.foto && c.S.fotoUrl(ea.foto));
  $('#avaPrevia').hidden = $('#avaSemFoto').hidden = !url;
  if (url) $('#avaPrevia').src = url;
}
function abrir(a = null) {
  ea = a ? { ...a } : { id: 'a-' + Math.random().toString(36).slice(2, 8), foto: '', ativo: true };
  $('#avaTitle').textContent = a ? 'Editar avaliação' : 'Nova avaliação';
  form.nome.value = a?.nome || ''; form.texto.value = a?.texto || ''; form.ativo.checked = ea.ativo !== false;
  $('#apagarAva').hidden = !a;
  mostrarFoto(); sheet.showModal();
}

// ctx: { S, toast, busy, fail, dados, salvarLoja, loadImage, toBlob }
export function iniciarAvaliacoes(ctx) {
  c = ctx;
  $('#newAva').addEventListener('click', () => abrir());
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  $('#avaFoto').addEventListener('change', async e => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    c.busy('Preparando a foto…');
    try {
      const img = await c.loadImage(f), k = Math.min(1, 900 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, cv.width, cv.height);
      ea._blob = await c.toBlob(cv, 'image/jpeg', .84); ea._url = URL.createObjectURL(ea._blob);
      mostrarFoto(); c.busy();
    } catch (err) { c.fail(err, 'abrir essa foto'); }
  });
  $('#avaSemFoto').addEventListener('click', () => { ea.foto = ''; delete ea._blob; delete ea._url; mostrarFoto(); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const nome = form.nome.value.trim(), texto = form.texto.value.trim();
    if (!nome) { c.toast('Coloque o nome da cliente.'); form.nome.focus(); return; }
    if (!texto) { c.toast('Escreva o que a cliente falou.'); form.texto.focus(); return; }
    try { if (ea._blob) { c.busy('Salvando…'); ea.foto = await c.S.uploadFoto(ea._blob, 'avaliacoes'); delete ea._blob; } }
    catch (err) { c.fail(err, 'subir a foto'); return; }
    const a = { id: ea.id, nome, texto, foto: ea.foto, ativo: form.ativo.checked }, l = [...c.dados().loja.avaliacoes], i = l.findIndex(x => x.id === a.id);
    if (i >= 0) l[i] = a; else l.unshift(a);
    if (await salvar(l, 'Avaliação salva.')) sheet.close();
  });
  $('#apagarAva').addEventListener('click', async () => { if (confirm(`Apagar a avaliação de “${ea.nome}”?`) && await salvar(c.dados().loja.avaliacoes.filter(x => x.id !== ea.id), 'Avaliação apagada.')) sheet.close(); });
}
