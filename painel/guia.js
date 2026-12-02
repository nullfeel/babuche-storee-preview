// Primeiro acesso guiado: uma faixa leva a dona de passo em passo, percebe quando salvou e continua depois de recarregar.
import { passos } from './inicio.js';

const $ = s => document.querySelector(s);
const CHAVE = 'babuche-guia';
let ctx = null, i = -1, relogio = 0;
const guardar = () => { try { i < 0 ? localStorage.removeItem(CHAVE) : localStorage.setItem(CHAVE, String(i)); } catch { /* modo privado */ } };

// ctx: { dados(), ir(passo), fim() }
export function iniciarGuia(c) {
  ctx = c;
  $('#guiaComecar').addEventListener('click', () => {
    const ps = passos(ctx.dados()), k = ps.findIndex(p => !p.ok);
    if (k >= 0) abrir(k);
  });
  $('#guiaProximo').addEventListener('click', () => {
    const ps = passos(ctx.dados()), k = ps.findIndex((p, n) => n > i && !p.ok);
    k < 0 ? fechar(true) : abrir(k);
  });
  $('#guiaSair').addEventListener('click', () => fechar(true));
  $('#guiaIr').addEventListener('click', () => ctx.ir(passos(ctx.dados())[i]));
  let salvo = null; try { salvo = localStorage.getItem(CHAVE); } catch { /* modo privado */ }
  if (salvo !== null && passos(ctx.dados())[+salvo]) abrir(+salvo);
}
function abrir(k) {
  i = k; guardar();
  $('#guia').hidden = false;
  pintar();
  // a faixa acompanha o que foi salvo, em qualquer aba do painel
  clearInterval(relogio); relogio = setInterval(pintar, 500);
  ctx.ir(passos(ctx.dados())[i]);
}
function fechar(inicio) { i = -1; guardar(); clearInterval(relogio); $('#guia').hidden = true; if (inicio) ctx.fim(); }
let pintado = '';
function pintar() {
  const ps = passos(ctx.dados()), p = ps[i], resta = ps.some((x, n) => n > i && !x.ok), chave = [i, p.ok, resta].join();
  if (chave === pintado) return;
  pintado = chave;
  $('#guia').classList.toggle('is-feito', p.ok);
  $('#guiaPasso').textContent = `Passo ${i + 1} de ${ps.length}${p.ok ? ': feito!' : ''}`;
  $('#guiaTitulo').textContent = p.t;
  $('#guiaDica').textContent = p.ok ? 'Salvo. Pode seguir.' : p.dica;
  $('#guiaProximo').textContent = resta ? (p.ok ? 'Próximo' : 'Pular') : 'Terminar';
  $('#guiaProximo').className = `btn ${p.ok ? 'btn--pink' : 'btn--white'}`;
  $('#guiaIr').hidden = p.ok;
}
