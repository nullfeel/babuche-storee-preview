// Recorte de fundo por cor, feito no próprio aparelho (sem enviar a foto pra lugar nenhum).
// Funciona melhor com o boton fotografado em cima de uma folha lisa (branca ou colorida).

const nb4 = (i, w, N) => {
  const x = i % w;
  return [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i + w < N ? i + w : -1];
};

function borderIdx(w, h) {
  const b = [];
  for (let x = 0; x < w; x++) b.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) b.push(y * w, y * w + w - 1);
  return b;
}

// distância de cada pixel até a cor de fundo mais próxima (3 cores tiradas da borda)
function bgDistance(d, w, h) {
  const N = w * h, border = borderIdx(w, h).filter((_, k) => k % 2 === 0);
  const px = i => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
  let cs = [0, 1, 2].map(k => px(border[Math.floor((k * border.length) / 3)]));
  for (let it = 0; it < 8; it++) {
    const acc = cs.map(() => [0, 0, 0, 0]);
    for (const i of border) {
      const p = px(i); let b = 0, bd = Infinity;
      cs.forEach((c, k) => { const dd = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2; if (dd < bd) { bd = dd; b = k; } });
      const a = acc[b]; a[0] += p[0]; a[1] += p[1]; a[2] += p[2]; a[3]++;
    }
    cs = cs.map((c, k) => (acc[k][3] ? acc[k].slice(0, 3).map(v => v / acc[k][3]) : c));
  }
  const dist = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let bd = Infinity;
    for (const c of cs) { const dd = (c[0] - d[i * 4]) ** 2 + (c[1] - d[i * 4 + 1]) ** 2 + (c[2] - d[i * 4 + 2]) ** 2; if (dd < bd) bd = dd; }
    dist[i] = Math.sqrt(bd);
  }
  return dist;
}

// abertura morfológica: corta fiapos finos que ligam o boton a sujeiras
function open(mask, w, h, r) {
  const N = w * h, er = new Uint8Array(N), out = new Uint8Array(N);
  // erosão separável (horizontal depois vertical)
  const tmp = new Uint8Array(N);
  for (let y = 0; y < h; y++) { let run = 0; for (let x = 0; x < w; x++) { run = mask[y * w + x] ? run + 1 : 0; tmp[y * w + x] = run; } }
  const hz = new Uint8Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const xe = Math.min(w - 1, x + r); hz[y * w + x] = tmp[y * w + xe] >= xe - Math.max(0, x - r) + 1 ? 1 : 0; }
  for (let x = 0; x < w; x++) { let run = 0; for (let y = 0; y < h; y++) { run = hz[y * w + x] ? run + 1 : 0; tmp[y * w + x] = run; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ye = Math.min(h - 1, y + r); er[y * w + x] = tmp[ye * w + x] >= ye - Math.max(0, y - r) + 1 ? 1 : 0; }
  // dilatação separável
  const d1 = new Uint8Array(N);
  for (let y = 0; y < h; y++) { let last = -1e9; for (let x = 0; x < w; x++) { if (er[y * w + x]) last = x; if (x - last <= r) d1[y * w + x] = 1; } last = 1e9; for (let x = w - 1; x >= 0; x--) { if (er[y * w + x]) last = x; if (last - x <= r) d1[y * w + x] = 1; } }
  for (let x = 0; x < w; x++) { let last = -1e9; for (let y = 0; y < h; y++) { if (d1[y * w + x]) last = y; if (y - last <= r) out[y * w + x] = 1; } last = 1e9; for (let y = h - 1; y >= 0; y--) { if (d1[y * w + x]) last = y; if (last - y <= r) out[y * w + x] = 1; } }
  return out;
}

// partes: 1 = só o maior pedaço; 0.25 = também os que têm pelo menos 25% do maior (os dois pés da babuche)
function largest(mask, w, h, partes = 1) {
  const N = w * h, lab = new Int32Array(N).fill(-1), q = new Int32Array(N);
  let best = -1, bestN = 0, L = 0; const tam = [];
  for (let s = 0; s < N; s++) {
    if (!mask[s] || lab[s] >= 0) continue;
    let qh = 0, qt = 0, n = 0; q[qt++] = s; lab[s] = L;
    while (qh < qt) { const i = q[qh++]; n++; for (const j of nb4(i, w, N)) if (j >= 0 && mask[j] && lab[j] < 0) { lab[j] = L; q[qt++] = j; } }
    tam[L] = n;
    if (n > bestN) { bestN = n; best = L; }
    L++;
  }
  const out = new Uint8Array(N);
  for (let i = 0; i < N; i++) out[i] = lab[i] >= 0 && (lab[i] === best || (partes < 1 && tam[lab[i]] >= bestN * partes)) ? 1 : 0;
  // fecha buracos internos pequenos (furos de luz dentro do boton) — mantém buracos grandes
  return out;
}

/**
 * Calcula a máscara do boton. Retorna Uint8Array (1 = boton).
 * tol: quanto maior, mais cor de fundo é removida.
 */
export function autoMask(d, w, h, tol = 40, partes = 1) {
  const N = w * h, dist = bgDistance(d, w, h);
  const bg = new Uint8Array(N), q = new Int32Array(N);
  let qh = 0, qt = 0;
  for (const i of borderIdx(w, h)) if (dist[i] < tol && !bg[i]) { bg[i] = 1; q[qt++] = i; }
  while (qh < qt) { const i = q[qh++]; for (const j of nb4(i, w, N)) if (j >= 0 && !bg[j] && dist[j] < tol) { bg[j] = 1; q[qt++] = j; } }
  let fg = new Uint8Array(N);
  for (let i = 0; i < N; i++) fg[i] = bg[i] ? 0 : 1;
  fg = open(fg, w, h, Math.max(1, Math.round(Math.min(w, h) / 110)));
  return { mask: largest(fg, w, h, partes), dist, tol };
}

/** Varinha: apaga a região parecida e conectada ao ponto tocado. */
export function wandErase(d, w, h, mask, x, y, tol = 30) {
  const N = w * h, s = y * w + x;
  if (!mask[s]) return 0;
  const r0 = d[s * 4], g0 = d[s * 4 + 1], b0 = d[s * 4 + 2];
  const t2 = tol * tol, seen = new Uint8Array(N), q = new Int32Array(N);
  let qh = 0, qt = 0, n = 0; q[qt++] = s; seen[s] = 1;
  while (qh < qt) {
    const i = q[qh++]; mask[i] = 0; n++;
    for (const j of nb4(i, w, N)) {
      if (j < 0 || seen[j] || !mask[j]) continue;
      const dr = d[j * 4] - r0, dg = d[j * 4 + 1] - g0, db = d[j * 4 + 2] - b0;
      if (dr * dr + dg * dg + db * db < t2) { seen[j] = 1; q[qt++] = j; }
    }
  }
  return n;
}

/** Máscara redonda (pra botons redondos ou quando o fundo atrapalha). */
export function circleMask(w, h, pad = 0.03) {
  const m = new Uint8Array(w * h), cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2 * (1 - pad);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = (x - cx) ** 2 + (y - cy) ** 2 <= r * r ? 1 : 0;
  return m;
}

/** Aplica a máscara no alfa, com borda suavizada de ~1px. */
export function applyMask(src, w, h, mask) {
  const out = new Uint8ClampedArray(src);
  const N = w * h;
  for (let i = 0; i < N; i++) {
    if (!mask[i]) { out[i * 4 + 3] = 0; continue; }
    let k = 0;
    for (const j of nb4(i, w, N)) if (j >= 0 && !mask[j]) k++;
    out[i * 4 + 3] = k ? 150 : 255;
  }
  return out;
}

/** Caixa que contém o boton (pra cortar a sobra transparente). */
export function bbox(mask, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
