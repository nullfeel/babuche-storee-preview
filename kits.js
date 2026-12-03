// Kits prontos da loja: { id, nome, modelo, cor, botons: { idDoFuro: 'idDoBoton' | '#A' }, ativo }, guardados em ajustes.loja.kits.
const itemDe = v => (String(v).startsWith('#') ? { kind: 'letter', char: String(v).slice(1, 2) } : { kind: 'pin', id: String(v) });

// par do montador a partir do kit; null quando o modelo saiu do site ou nenhum boton dele existe mais
export function parDoKit(kit, modelos, pins) {
  const m = modelos.find(x => x.id === kit.modelo && x.ativo);
  if (!m) return null;
  const botons = {};
  for (const [furo, v] of Object.entries(kit.botons || {})) {
    const i = (m.furos || []).findIndex(f => f.id === furo), b = itemDe(v);
    if (i >= 0 && (b.kind === 'letter' || pins[b.id])) botons[i] = b;
  }
  if (!Object.keys(botons).length) return null;
  const cor = m.cores?.some(c => c.nome === kit.cor) ? kit.cor : (m.cores?.[0]?.nome ?? '');
  return { modelo: m.id, cor, tamanho: '', botons };
}
export const botonsDoKit = (botons, furos) => Object.fromEntries(Object.entries(botons).filter(([i]) => furos[i]?.id).map(([i, b]) => [furos[i].id, b.kind === 'letter' ? '#' + b.char : b.id]));
