// Arruma os botons na babuche pra dar pra ver cada um. Furos: [{ i, x, y, r, lado }] nas medidas do desenho.
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// quanto cada boton diminui (1 = tamanho cheio): só quando o furo vizinho também está ocupado
export function escalas(furos, ocupados) {
  const l = furos.filter(f => ocupados.includes(f.i)), e = Object.fromEntries(l.map(f => [f.i, 1]));
  l.forEach((a, n) => l.slice(n + 1).forEach(b => {
    const s = Math.max(.6, dist(a, b) / (a.r + b.r) * 1.05);
    if (s < 1) { e[a.i] = Math.min(e[a.i], s); e[b.i] = Math.min(e[b.i], s); }
  }));
  return e;
}

// furos pra escrever n letras: da esquerda pra direita, o mais reto possível, no pé do furo escolhido e passando por ele
export function furosDoNome(livres, k0, n) {
  const ini = livres.find(f => f.i === k0), pe = livres.filter(f => f.lado === ini.lado).sort((a, b) => a.x - b.x);
  // melhor[c][j][t]: menor custo de c letras terminando no furo j, já tendo (t) ou não passado pelo escolhido
  let fim = pe.map(f => { const t = f.i === k0; return [t ? null : { v: 0, c: [f.i] }, t ? { v: 0, c: [f.i] } : null]; });
  for (let c = 1; c < n; c++) {
    fim = pe.map((f, j) => {
      const out = [null, null];
      for (let k = 0; k < j; k++) {
        const a = pe[k], d = dist(a, f), dx = f.x - a.x;
        if (dx < a.r * .35) continue;
        const ideal = a.r + f.r, aperto = Math.max(0, 1 - d / ideal), custo = ((f.y - a.y) / d) ** 2 + 1.5 * aperto ** 2 + .3 * Math.max(0, d / ideal - 1);
        for (const t of [0, 1]) {
          const p = fim[k][t]; if (!p) continue;
          const u = t || f.i === k0 ? 1 : 0, v = p.v + custo;
          if (!out[u] || v < out[u].v) out[u] = { v, c: [...p.c, f.i] };
        }
      }
      return out;
    });
  }
  const bons = fim.map(x => x[1]).filter(Boolean).sort((a, b) => a.v - b.v);
  if (bons.length) return bons[0].c;
  // não cabe numa linha: começa no escolhido e segue pelos mais perto, no mesmo pé primeiro
  return [ini, ...livres.filter(f => f !== ini).sort((a, b) => (a.lado !== ini.lado) - (b.lado !== ini.lado) || dist(a, ini) - dist(b, ini))].slice(0, n).map(f => f.i);
}
