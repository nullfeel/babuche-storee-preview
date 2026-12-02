// Aba Site: textos, fotos, entrega, pagamento, aviso, seções, temas e numerações (tudo em ajustes.loja).
import { TEXTOS, PAGAMENTOS, PALETAS, SAUDACAO, lerNumeros, usuarioInsta } from '../loja.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const FOTOS = { logo: ['Logo', 'img/logo.jpg'], presente: ['Foto do presente', 'img/b02.jpg'] };
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

const f = $('#siteForm');
let ctx, data, sujo = false, bairros = [], temas = [], pag = [], fotos = {}, novas = {}, paleta = 'rosa';
const num = v => Number(String(v).replace(',', '.'));
const marcar = () => { sujo = true; f.classList.add('is-sujo'); };

// recarregar o painel (ao salvar um boton, por exemplo) não apaga o que ainda não foi salvo aqui
export function preencherSite(d) {
  data = d;
  if (sujo) return;
  const l = d.loja, e = f.elements;
  e.retirar.checked = l.entrega.retirar; e.entregar.checked = l.entrega.entregar;
  e.gratisAcima.value = l.entrega.gratisAcima ?? '';
  e.avisoLigado.checked = l.aviso.ligado; e.avisoTexto.value = l.aviso.texto;
  for (const k of ['vitrine', 'presente', 'festas']) e['sec-' + k].checked = l.secoes[k];
  for (const k of ['endereco', 'bairro', 'horario']) e[k].value = l[k];
  e.instagram.value = '@' + usuarioInsta(l.instagram);
  e.gradeInfantil.value = l.grades.Infantil.join(', '); e.gradeAdulto.value = l.grades.Adulto.join(', ');
  bairros = structuredClone(l.entrega.bairros); temas = structuredClone(l.temas); pag = [...l.pagamentos]; fotos = { ...l.fotos }; novas = {}; paleta = l.paleta;
  e.saudacao.value = l.saudacao || SAUDACAO;
  const grupos = [...new Set(TEXTOS.map(t => t.grupo))];
  $('#textoList').innerHTML = grupos.map(g => `<h3 class="cfg__g">${g}</h3>` + TEXTOS.filter(t => t.grupo === g).map(t => {
    const v = esc(l.textos[t.k] || t.padrao);
    return `<label class="field"><span>${t.rotulo}${t.dica ? ` <small>(${t.dica})</small>` : ''}</span>${t.longo ? `<textarea rows="3" maxlength="400" data-texto="${t.k}">${v}</textarea>` : `<input maxlength="60" data-texto="${t.k}" value="${v}">`}</label>`;
  }).join('')).join('') + '<p class="sub">Deixar um texto vazio volta ao original.</p>';
  desenharBairros(); desenharTemas(); desenharPag(); desenharFotos(); desenharPaletas();
}
function desenharPaletas() {
  const base = { pink: '#FF8DBB', butter: '#FFE07A', mint: '#8EDDB9', sky: '#9ED6FF', 'pink-d': '#F0508A' };
  $('#paletaList').innerHTML = Object.entries(PALETAS).map(([k, p]) => { const c = { ...base, ...p.cores }; return `<label class="paleta"><input type="radio" name="paleta" value="${k}"${k === paleta ? ' checked' : ''}><span class="paleta__cores" aria-hidden="true">${['pink', 'butter', 'pink-d', 'mint', 'sky'].map(x => `<i style="background:${c[x]}"></i>`).join('')}</span><b>${p.nome}</b></label>`; }).join('');
  $$('#paletaList input').forEach(i => i.addEventListener('change', () => (paleta = i.value)));
}

function desenharBairros() {
  $('#bairroList').innerHTML = bairros.map((b, i) => `<li class="linha linha--bairro"><input data-b="${i}" data-c="nome" value="${esc(b.nome)}" maxlength="40" placeholder="Bairro" aria-label="Bairro"><span class="money"><i>R$</i><input data-b="${i}" data-c="taxa" type="number" inputmode="decimal" min="0" step="0.5" value="${b.taxa ?? ''}" placeholder="0" aria-label="Valor da entrega"></span><button type="button" class="iconbtn" data-del="${i}" aria-label="Tirar ${esc(b.nome || 'bairro')}">${X}</button></li>`).join('');
  $$('#bairroList input').forEach(n => n.addEventListener('input', () => (bairros[+n.dataset.b][n.dataset.c] = n.value)));
  $$('#bairroList [data-del]').forEach(n => n.addEventListener('click', () => { bairros.splice(+n.dataset.del, 1); marcar(); desenharBairros(); }));
}
function desenharTemas() {
  $('#temaList').innerHTML = temas.map((t, i) => `<li class="linha"><input data-i="${i}" value="${esc(t.nome)}" maxlength="24" placeholder="Nome do tema" aria-label="Tema"><button type="button" class="iconbtn" data-del="${i}" aria-label="Tirar ${esc(t.nome || 'tema')}">${X}</button></li>`).join('');
  $$('#temaList input').forEach(n => n.addEventListener('input', () => (temas[+n.dataset.i].nome = n.value)));
  $$('#temaList [data-del]').forEach(n => n.addEventListener('click', () => { temas.splice(+n.dataset.del, 1); marcar(); desenharTemas(); }));
}
function desenharPag() {
  $('#pagPick').innerHTML = PAGAMENTOS.map(p => `<button type="button" class="chip" aria-pressed="${pag.includes(p)}" data-p="${p}">${p}</button>`).join('');
  $$('#pagPick .chip').forEach(b => b.addEventListener('click', () => { const p = b.dataset.p; pag = PAGAMENTOS.filter(x => (x === p ? !pag.includes(p) : pag.includes(x))); marcar(); desenharPag(); }));
}
function desenharFotos() {
  $('#fotoList').innerHTML = Object.entries(FOTOS).map(([k, [nome, padrao]]) => `<div class="foto"><b>${nome}</b><img src="${esc(novas[k]?.url || ctx.S.fotoUrl(fotos[k] || padrao))}" alt=""><label class="btn btn--white"><input type="file" accept="image/*" class="file" data-foto="${k}">Trocar</label>${fotos[k] || novas[k] ? `<button type="button" class="link" data-volta="${k}">Voltar à original</button>` : ''}</div>`).join('');
  $$('#fotoList [data-foto]').forEach(n => n.addEventListener('change', async () => {
    const arq = n.files?.[0]; if (!arq) return;
    ctx.busy('Preparando a foto…');
    try {
      const img = await ctx.loadImage(arq), k = Math.min(1, 1200 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      const blob = await ctx.toBlob(c, 'image/jpeg', .86);
      novas[n.dataset.foto] = { blob, url: URL.createObjectURL(blob) };
      marcar(); desenharFotos(); ctx.busy();
    } catch (e) { ctx.fail(e, 'abrir essa foto'); }
  }));
  $$('#fotoList [data-volta]').forEach(n => n.addEventListener('click', () => { delete fotos[n.dataset.volta]; delete novas[n.dataset.volta]; marcar(); desenharFotos(); }));
}

export function iniciarSite(c) {
  ctx = c;
  f.addEventListener('input', marcar);
  addEventListener('beforeunload', e => { if (sujo) e.preventDefault(); });
  $('#addBairro').addEventListener('click', () => { bairros.push({ nome: '', taxa: '' }); marcar(); desenharBairros(); $$('#bairroList [data-c=nome]').at(-1).focus(); });
  $('#addTema').addEventListener('click', () => { temas.push({ id: 't-' + Math.random().toString(36).slice(2, 8), nome: '' }); marcar(); desenharTemas(); $$('#temaList input').at(-1).focus(); });
  $('#exportar').addEventListener('click', async () => {
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(await ctx.S.exportar());
      a.download = `babuche-painel-${new Date().toLocaleDateString('sv-SE')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) { ctx.fail(e, 'baixar a cópia'); }
  });
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    const e = f.elements, erro = (t, n) => { ctx.toast(t); if (n) { const d = n.closest('details'); if (d) d.open = true; n.focus(); } };
    if (!e.retirar.checked && !e.entregar.checked) return erro('Deixe ligada a retirada ou a entrega.', e.retirar);
    const bs = bairros.map(b => ({ nome: b.nome.trim(), taxa: b.taxa === '' ? 0 : num(b.taxa) })).filter(b => b.nome);
    if (bs.some(b => !(b.taxa >= 0))) return erro('Confira o valor da entrega dos bairros.', $('#bairroList [data-c=taxa]'));
    if (new Set(bs.map(b => b.nome.toLowerCase())).size < bs.length) return erro('Tem bairro repetido.', $('#bairroList input'));
    const g = e.gratisAcima.value === '' ? null : num(e.gratisAcima.value);
    if (g != null && !(g >= 0)) return erro('Confira o valor da entrega grátis.', e.gratisAcima);
    const inf = lerNumeros(e.gradeInfantil.value), ad = lerNumeros(e.gradeAdulto.value);
    if (!inf.length) return erro('Coloque os números do infantil.', e.gradeInfantil);
    if (!ad.length) return erro('Coloque os números do adulto.', e.gradeAdulto);
    if (inf.some(n => ad.includes(n))) return erro('Tem número repetido no infantil e no adulto.', e.gradeAdulto);
    if (e.avisoLigado.checked && !e.avisoTexto.value.trim()) return erro('Escreva o texto do aviso.', e.avisoTexto);
    if (!e.endereco.value.trim()) return erro('Falta o endereço.', e.endereco);
    ctx.busy('Salvando…');
    try {
      const fs = { ...fotos };
      for (const k in novas) fs[k] = await ctx.S.uploadFoto(novas[k].blob, 'site');
      // só guarda o texto que mudou: assim o original continua valendo pros outros
      const textos = {};
      for (const t of TEXTOS) { const v = $(`[data-texto="${t.k}"]`).value.trim(); if (v && v !== t.padrao) textos[t.k] = v; }
      const loja = {
        ...data.loja, endereco: e.endereco.value.trim(), bairro: e.bairro.value.trim(), horario: e.horario.value.trim(), instagram: usuarioInsta(e.instagram.value),
        entrega: { retirar: e.retirar.checked, entregar: e.entregar.checked, bairros: bs, gratisAcima: g }, pagamentos: pag,
        aviso: { ligado: e.avisoLigado.checked, texto: e.avisoTexto.value.trim() },
        secoes: Object.fromEntries(['vitrine', 'presente', 'festas'].map(k => [k, e['sec-' + k].checked])),
        textos, paleta, saudacao: e.saudacao.value.trim() === SAUDACAO ? '' : e.saudacao.value.trim(), fotos: fs, temas: temas.map(t => ({ ...t, nome: t.nome.trim() })).filter(t => t.nome), grades: { Infantil: inf, Adulto: ad },
      };
      await ctx.S.saveAjustes(data.precos, loja);
      sujo = false; f.classList.remove('is-sujo');
      data.loja = loja; ctx.pronto(loja); preencherSite(data); ctx.busy();
      ctx.toast(ctx.S.live ? 'Salvo! Já vale no site.' : 'Salvo neste aparelho.');
    } catch (err) { ctx.fail(err, 'salvar o site'); }
  });
}
