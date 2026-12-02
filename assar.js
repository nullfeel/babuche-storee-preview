// Deixa prontas, uma vez só, as imagens que tinham efeito ao vivo (a tinta da babuche e o contorno dos botons).
// Efeito SVG é refeito a cada quadro da animação e trava o celular; imagem pronta só é copiada na tela.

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
  if (!/^(data|blob):/.test(src)) img.crossOrigin = 'anonymous';
  img.onload = () => ok(img); img.onerror = () => erro(new Error('imagem: ' + src));
  img.src = src;
});
const tela = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const paraUrl = cv => new Promise((ok, erro) => cv.toBlob(b => (b ? ok(URL.createObjectURL(b)) : erro(new Error('sem imagem'))), 'image/webp', 0.9));

// cada resultado fica guardado; `pronta` responde na hora quando a imagem já existe
const feitas = new Map(), fazendo = new Map();
function guardar(chave, fazer) {
  if (!fazendo.has(chave)) {
    const p = fazer().then(url => { feitas.set(chave, url); return url; });
    p.catch(() => fazendo.delete(chave));
    fazendo.set(chave, p);
  }
  return fazendo.get(chave);
}
const kTinta = (url, hex) => `t|${hex}|${url}`, kBoton = url => `b|${url}`;
export const tintaPronta = (url, hex) => feitas.get(kTinta(url, hex));
export const botonPronto = url => feitas.get(kBoton(url));

export const assarTinta = (url, hex) => guardar(kTinta(url, hex), async () => {
  const img = await carregar(url);
  const w = Math.min(1100, img.naturalWidth), h = Math.round(w * img.naturalHeight / img.naturalWidth);
  const cv = tela(w, h), ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h);
  tingir(d.data, hex); ctx.putImageData(d, 0, 0);
  return paraUrl(cv);
});

// boton com o contorno branco, o traço escuro e a sombrinha do filtro #sticker
const LADO = 180, BORDA = 24, U = LADO / 37;
export const FOLGA = (LADO + BORDA * 2) / LADO; // a imagem pronta é maior que o boton, por causa do contorno
export const assarBoton = url => guardar(kBoton(url), async () => {
  const img = await carregar(url);
  const T = LADO + BORDA * 2, k = LADO / Math.max(img.naturalWidth, img.naturalHeight);
  const w = img.naturalWidth * k, h = img.naturalHeight * k;
  const base = tela(T, T); base.getContext('2d').drawImage(img, (T - w) / 2, (T - h) / 2, w, h);
  const sombra = cor => { const c = tela(T, T), x = c.getContext('2d'); x.drawImage(base, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = cor; x.fillRect(0, 0, T, T); return c; };
  const cv = tela(T, T), ctx = cv.getContext('2d');
  const contorno = (s, raio, dy = 0) => { for (let a = 0; a < 24; a++) ctx.drawImage(s, Math.cos(a * Math.PI / 12) * raio, Math.sin(a * Math.PI / 12) * raio + dy); };
  const escuro = sombra('#3A1D2C');
  contorno(escuro, 2.6 * U, 2.2 * U); contorno(escuro, 2.6 * U); contorno(sombra('#fff'), 1.4 * U);
  ctx.drawImage(base, 0, 0);
  return paraUrl(cv);
});
