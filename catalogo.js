// Catálogo de babuches: cada cor de cada modelo, com a foto daquela cor (ou a do modelo), a marca e o preço.

// foto que aparece pra uma cor: a dela; sem ela, a do modelo pintada na cor (só quando a foto do modelo é recortada)
export function fotoDe(m, c) {
  if (c?.foto) return { src: c.foto, tingir: false, real: true };
  return { src: m.foto || '', tingir: !!(m.foto && m.tingir !== false && c?.hex), real: false };
}

const menorPreco = m => Math.min(m.preco, typeof m.precoInfantil === 'number' ? m.precoInfantil : m.preco);

export function itensCatalogo(modelos) {
  return modelos.filter(m => m.ativo !== false).flatMap(m => (m.cores || []).filter(c => !c.esgotada).map(c => ({
    modelo: m.id, nome: m.nome, marca: (m.marca || '').trim(), cor: c.nome, hex: c.hex, preco: menorPreco(m), ...fotoDe(m, c),
  })));
}

export function marcasDe(modelos) {
  const vistas = new Map();
  for (const m of modelos) { const t = (m.marca || '').trim(); if (t && !vistas.has(t.toLowerCase())) vistas.set(t.toLowerCase(), t); }
  return [...vistas.values()];
}

// quantos botons cabem num par desse modelo
export const maxBotons = m => (m?.maxBotons > 0 ? m.maxBotons : m?.furos?.length || 12);
