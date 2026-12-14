// Botons avulsos e kits de botons no pedido: kits do site, busca no catálogo, pares que contam e o "extras" do pedido.
const semAcento = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// kits da loja que dá para vender: ativos, com foto, nome, quantidade e preço; por ordem
export const kitsDoSite = loja => (loja?.kitsBotons || [])
  .filter(k => k && k.ativo && k.foto && k.nome && k.qtd >= 1 && k.preco > 0)
  .sort((a, b) => (a.ordem || 0) - (b.ordem || 0));

export const filtrarBotons = (pins, { busca = '', tipo = '' } = {}) => {
  const q = semAcento(busca).trim();
  return pins.filter(p => (!tipo || p.tipo === tipo) && (!q || semAcento(p.nome).includes(q)));
};

// par sem número e sem botons é ignorado
export const paresDeVerdade = pares => pares.filter(p => p.tamanho || Object.keys(p.botons || {}).length);

export const novosExtras = () => ({ botons: {}, kits: {} });
export const contarExtras = extras => [extras?.botons, extras?.kits].reduce((s, o) => s + Object.values(o || {}).reduce((a, n) => a + n, 0), 0);
