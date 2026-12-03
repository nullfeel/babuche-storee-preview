// Aba Início: a babuche que ganha um boton a cada parte da loja configurada, pausa dos pedidos e atalhos.
import { montarPalco } from '../palco-foto.js';
import { ordemFuros } from '../carrinho.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const NS = 'http://www.w3.org/2000/svg';

// a foto que veio com o site é só de exemplo: cada modelo precisa da foto da loja
export const fotoDeExemplo = m => !m.foto || m.foto.includes('base-3x4');
const juntar = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0]);

// cada passo olha o que está salvo de verdade
export function passos(d) {
  const l = d.loja, mods = d.modelos.filter(m => m.ativo);
  const fotos = mods.map(m => m.foto);
  return [
    { ok: !!l.whatsapp, t: 'WhatsApp que recebe os pedidos', go: 'precos', foco: '[name=whatsapp]', dica: 'Escreva o número com DDD e toque em salvar.' },
    { ok: !l.entrega.entregar || l.entrega.bairros.length > 0, t: 'Bairros e valor da entrega', go: 'site', abre: 'entrega', dica: 'Toque em “+ Bairro”, coloque o valor e salve o site.' },
    { ok: l.pagamentos.length > 0, t: 'Formas de pagamento', go: 'site', abre: 'entrega', dica: 'Marque o que você aceita e salve o site.' },
    { ok: mods.length > 0 && !mods.some(fotoDeExemplo) && new Set(fotos).size === fotos.length, t: 'Foto própria em cada modelo', go: 'precos', foco: '#modelList .mcard', dica: 'Abra cada modelo, suba a foto da babuche lisa, marque os furos e salve.' },
    { ok: !!l.horario, t: 'Horário da loja', go: 'site', abre: 'endereco', dica: 'Escreva o horário e salve o site.' },
    { ok: d.combos.some(c => c.ativo), t: 'Um combo ligado', go: 'precos', foco: '#newCombo', dica: 'Ligue um dos combos prontos ou crie o seu.' },
  ];
}

export function renderInicio(data, { ir, salvarPausa, abrirModelo }) {
  const semFoto = data.modelos.filter(m => m.ativo && fotoDeExemplo(m));
  $('#faltaFoto').hidden = !semFoto.length;
  if (semFoto.length) $('#faltaFotoTxt').textContent = `${semFoto.length === 1 ? 'Este modelo ainda usa' : 'Estes modelos ainda usam'} uma foto de exemplo: ${juntar(semFoto.map(m => m.nome))}. Tire a foto do par liso, sem botons, num fundo de cor diferente da babuche.`;
  $('#faltaFotoBtn').onclick = () => abrirModelo(semFoto[0]);
  const ps = passos(data), feitos = ps.filter(p => p.ok).length;
  const n = (v, um, varios) => `<b>${v}</b> ${v === 1 ? um : varios}`;
  const on = l => l.filter(x => x.ativo).length;
  $('#iniResumo').innerHTML = [
    ['pins', n(on(data.pins), 'boton no site', 'botons no site')], ['posts', n(on(data.posts), 'foto na vitrine', 'fotos na vitrine')],
    ['precos', n(on(data.modelos), 'modelo à venda', 'modelos à venda')], ['precos', n(on(data.combos), 'combo ligado', 'combos ligados')],
  ].map(([go, h]) => `<li><button type="button" data-ir="${go}">${h}</button></li>`).join('');
  $('#iniFrase').textContent = feitos === ps.length ? 'Loja completa. Todos os botons no lugar!' : `${feitos} de ${ps.length} prontos. Cada parte pronta coloca um boton na babuche.`;
  $('#guiaComecar').hidden = feitos === ps.length;
  $('#guiaComecar').textContent = feitos ? 'Continuar passo a passo' : 'Começar passo a passo';
  $('#iniPassos').innerHTML = ps.map((p, i) => `<li><button type="button" data-passo="${i}" class="${p.ok ? 'ok' : ''}"><span class="marca" aria-hidden="true">${p.ok ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ''}</span><span>${esc(p.t)}</span><small>${p.ok ? 'Pronto' : 'Configurar'}</small></button></li>`).join('');
  $$('#iniPassos [data-passo]').forEach(b => b.addEventListener('click', () => ir(ps[+b.dataset.passo])));
  $$('#iniResumo [data-ir]').forEach(b => b.addEventListener('click', () => ir({ go: b.dataset.ir })));

  const svg = $('#iniBabuche'), m = data.modelos.find(x => x.ativo && x.foto && x.furos?.length >= ps.length);
  svg.innerHTML = ''; svg.toggleAttribute('hidden', !m);
  if (m) {
    const pl = montarPalco(svg, m, m.cores?.[0]), ordem = ordemFuros(m.furos, m.divisa ?? .5), pins = data.pins.filter(p => p.ativo);
    ps.forEach((p, i) => {
      const f = pl.furos[ordem[i]], pin = pins[(i * 5) % (pins.length || 1)], g = document.createElementNS(NS, p.ok && pin ? 'image' : 'circle');
      const at = p.ok && pin ? { href: data._url(pin.foto), x: f.x - f.r * 1.25, y: f.y - f.r * 1.25, width: f.r * 2.5, height: f.r * 2.5, class: 'ini-boton' } : { cx: f.x, cy: f.y, r: f.r * .9, class: 'ini-furo' };
      for (const k in at) g.setAttribute(k, at[k]);
      svg.append(g);
    });
  }

  const pausa = data.loja.pausa;
  $('#recebendo').checked = !pausa.ligado;
  $('#recebendoTxt').textContent = pausa.ligado ? 'Pedidos pausados. O site mostra o aviso abaixo.' : 'O site está recebendo pedidos.';
  $('#pausaBox').hidden = !pausa.ligado;
  $('#pausaTexto').value = pausa.texto;
  $('#recebendo').onchange = e => salvarPausa({ ligado: !e.target.checked, texto: $('#pausaTexto').value.trim() });
  $('#pausaSalvar').onclick = () => salvarPausa({ ligado: true, texto: $('#pausaTexto').value.trim() });
}
