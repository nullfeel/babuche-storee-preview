// Foto da montagem: desenha cada par do pedido numa imagem só, pra cliente mandar pra loja junto com o texto.
import { fotoUrl } from './store.js';
import { RAIO } from './palco-foto.js';

const INK = '#3A1D2C';

// mesma conta do filtro #tinta do site: cinza da foto × .7 + .34, multiplicado pela cor
export function tingir(data, hex) {
  const c = hex.replace('#', '').match(/\w\w/g).map(h => parseInt(h, 16) / 255);
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const cinza = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    const v = Math.min(1, cinza * 0.7 + 0.34);
    data[i] = v * c[0] * 255; data[i + 1] = v * c[1] * 255; data[i + 2] = v * c[2] * 255;
  }
  return data;
}

const carregar = src => new Promise((ok, erro) => {
  const img = new Image();
  if (!src.startsWith('data:')) img.crossOrigin = 'anonymous';
  img.onload = () => ok(img); img.onerror = () => erro(new Error('imagem: ' + src));
  img.src = src;
});

function textoCentro(ctx, t, x, y, max) {
  let tam = parseInt(ctx.font, 10);
  while (ctx.measureText(t).width > max && tam > 18) { tam -= 2; ctx.font = ctx.font.replace(/\d+px/, tam + 'px'); }
  ctx.fillText(t, x, y);
}

// pares: [{ modelo, cor, botons }]; titulos: uma linha por par; rodape: ex. "Total R$ 115,00"
export async function fotoDoPedido(pares, { modelos, info, titulos, rodape }) {
  try { await document.fonts.load('40px "Lilita One"'); } catch { /* fonte do sistema serve */ }
  const W = 1080, PAD = 48, LW = W - PAD * 2;
  const blocos = pares.map((p, i) => {
    const m = modelos[p.modelo];
    const h = m?.foto ? Math.round(LW / (m.aspecto || 1.6)) : 0;
    return { p, m, h, titulo: titulos[i] };
  });
  const H = 150 + blocos.reduce((s, b) => s + 70 + b.h + 30, 0) + 110;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#FFF4E8'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(58,29,44,.06)';
  for (let y = 22; y < H; y += 44) for (let x = 22 + ((y / 44) % 2) * 22; x < W; x += 44) { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
  ctx.textAlign = 'center'; ctx.fillStyle = INK;
  ctx.font = '64px "Lilita One", sans-serif'; ctx.fillText('Babuche Storee', W / 2, 92);
  ctx.font = '800 28px Nunito, sans-serif'; ctx.fillStyle = '#F0508A'; ctx.fillText('Minha montagem', W / 2, 132);

  let y = 150;
  for (const b of blocos) {
    ctx.fillStyle = INK; ctx.font = '40px "Lilita One", sans-serif';
    textoCentro(ctx, b.titulo, W / 2, y + 50, LW);
    y += 70;
    if (b.h) {
      const cor = b.m.cores?.find(c => c.nome === b.p.cor);
      const base = await carregar(fotoUrl(cor?.foto || b.m.foto));
      const tmp = document.createElement('canvas'); tmp.width = LW; tmp.height = b.h;
      const t = tmp.getContext('2d'); t.drawImage(base, 0, 0, LW, b.h);
      if (!cor?.foto && b.m.tingir !== false && cor?.hex) { const d = t.getImageData(0, 0, LW, b.h); tingir(d.data, cor.hex); t.putImageData(d, 0, 0); }
      ctx.drawImage(tmp, PAD, y);
      for (const [k, it] of Object.entries(b.p.botons || {})) {
        const f = b.m.furos?.[+k]; if (!f) continue;
        const cx = PAD + f.x * LW, cy = y + f.y * b.h, r = RAIO * LW * (f.s || 1);
        ctx.save(); ctx.shadowColor = 'rgba(58,29,44,.45)'; ctx.shadowOffsetY = 3; ctx.shadowBlur = 4;
        if (it.kind === 'letter') {
          ctx.beginPath(); ctx.arc(cx, cy, r * .85, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
          ctx.shadowColor = 'transparent'; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
          ctx.fillStyle = INK; ctx.font = `${Math.round(r * .95)}px "Lilita One", sans-serif`; ctx.textBaseline = 'middle'; ctx.fillText(it.char, cx, cy + 2);
        } else if (info[it.id]) {
          try { const img = await carregar(info[it.id].url); ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2); } catch { /* boton sem foto: pula */ }
        }
        ctx.restore();
      }
      y += b.h;
    }
    y += 30;
  }
  ctx.fillStyle = INK; ctx.font = '44px "Lilita One", sans-serif'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(rodape, W / 2, y + 60);
  return new Promise(ok => cv.toBlob(ok, 'image/png'));
}
