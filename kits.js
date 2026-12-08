// Kits prontos da loja: { id, nome, modelo, cor, botons: ['idDoBoton' | '#A', …], ativo }, guardados em ajustes.loja.kits.
// Kits antigos guardavam { idDoFuro: boton }; viram lista na ordem dos furos.
import { listaDe, comLista } from './carrinho.js';

const itemDe = v => (String(v).startsWith('#') ? { kind: 'letter', char: String(v).slice(1, 2) } : { kind: 'pin', id: String(v) });

const valores = (kit, m) => (Array.isArray(kit.botons) ? kit.botons
  : (m.furos || []).map(f => kit.botons?.[f.id]).filter(v => v != null));

// par do montador a partir do kit; null quando o modelo saiu do site ou nenhum boton dele existe mais
export function parDoKit(kit, modelos, pins) {
  const m = modelos.find(x => x.id === kit.modelo && x.ativo);
  if (!m) return null;
  const lista = valores(kit, m).map(itemDe).filter(b => b.kind === 'letter' || pins[b.id]);
  if (!lista.length) return null;
  const cor = m.cores?.some(c => c.nome === kit.cor) ? kit.cor : (m.cores?.[0]?.nome ?? '');
  return { modelo: m.id, cor, tamanho: '', botons: comLista(lista) };
}
export const botonsDoKit = botons => listaDe(botons).map(b => (b.kind === 'letter' ? '#' + b.char : b.id));
