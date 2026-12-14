// Configurações da loja que a dona muda no painel (aba Site). Tudo fica em ajustes.loja.
export const TEXTOS = [
  { k: 'pill', rotulo: 'Etiqueta do topo', grupo: 'Topo', padrao: 'Jardim Amanda · Hortolândia' },
  { k: 'titulo1', rotulo: 'Título, 1ª linha', grupo: 'Topo', padrao: 'Babuches' },
  { k: 'titulo2', rotulo: 'Título, 2ª linha', grupo: 'Topo', padrao: 'personalizadas' },
  { k: 'sub', rotulo: 'Frase do topo', dica: '{preco} vira o menor preço', grupo: 'Topo', longo: true, padrao: 'Escolha a cor, os botons e até a inicial de quem vai ganhar. Babuche a partir de {preco}, para adultos e crianças.' },
  { k: 'botao1', rotulo: 'Botão rosa', grupo: 'Topo', padrao: 'Montar a minha' },
  { k: 'botao2', rotulo: 'Botão branco', grupo: 'Topo', padrao: 'Ver o catálogo' },
  { k: 'catTitulo', rotulo: 'Título', grupo: 'Catálogo', padrao: 'Escolha a sua babuche' },
  { k: 'catTexto', rotulo: 'Texto', grupo: 'Catálogo', longo: true, padrao: 'Cada cor com a foto de verdade. Toque na que gostar e escolha os botons: a loja monta e te manda a foto pra aprovar.' },
  { k: 'botTitulo', rotulo: 'Título', grupo: 'Botons', padrao: 'Botons pra levar' },
  { k: 'botTexto', rotulo: 'Texto', grupo: 'Botons', longo: true, padrao: 'Leve só os botons ou um kit pronto. Pode juntar com a babuche no mesmo pedido.' },
  { k: 'monTitulo', rotulo: 'Título', grupo: 'Montador', padrao: 'Monte a sua babuche' },
  { k: 'monTexto', rotulo: 'Texto', grupo: 'Montador', longo: true, padrao: 'Escolha o modelo e a cor, os botons e o número. O pedido vai pro WhatsApp da loja, que monta do jeito dela e te manda a foto pra aprovar.' },
  { k: 'vitTitulo', rotulo: 'Título', grupo: 'Vitrine', padrao: 'Saíram da loja esta semana' },
  { k: 'vitTexto', rotulo: 'Texto', grupo: 'Vitrine', longo: true, padrao: 'Cada par é montado na mão, aqui no Jardim Amanda. Escolha um tema e veja como fica.' },
  { k: 'preEtiqueta', rotulo: 'Etiqueta', grupo: 'Presente', padrao: 'Presente de Natal' },
  { k: 'preTitulo', rotulo: 'Título', grupo: 'Presente', padrao: 'Mãe e filha combinando até no pé' },
  { k: 'preTexto', rotulo: 'Texto', grupo: 'Presente', longo: true, padrao: 'Dois pares iguais, um adulto e um infantil, cada um com a inicial de quem vai usar. A gente monta a dupla com os botons que vocês escolherem.' },
  { k: 'pcoTitulo', rotulo: 'Título', grupo: 'Preços', padrao: 'Quanto custa cada coisa' },
  { k: 'pcoTexto', rotulo: 'Texto', dica: '{preco} vira o menor preço', grupo: 'Preços', longo: true, padrao: 'A babuche lisa sai a partir de {preco}. Cada boton soma o valor dele, e você coloca quantos quiser.' },
  { k: 'fesTitulo', rotulo: 'Título', grupo: 'Festas', padrao: 'Leve o stand da Babuche pra sua festa' },
  { k: 'fesTexto', rotulo: 'Texto', grupo: 'Festas', longo: true, padrao: 'Aniversário, chá, evento da escola ou da empresa: a gente leva babuches, botons e acessórios pra montar no local. Chame no WhatsApp com a data e o número de convidados.' },
  { k: 'visTitulo', rotulo: 'Título', grupo: 'Visite a loja', padrao: 'Venha escolher pessoalmente' },
  { k: 'visTexto', rotulo: 'Texto', grupo: 'Visite a loja', longo: true, padrao: 'Dá pra ver as cores, provar a numeração e escolher os botons com calma. Pra confirmar o horário, chame antes no WhatsApp.' },
];
export const PAGAMENTOS = ['Pix', 'Cartão de crédito', 'Cartão de débito', 'Dinheiro'];
export const SAUDACAO = 'Olá, Babuche Storee! Montei meu pedido no site 💖';
// paletas prontas: trocam as variáveis de cor do style.css
export const PALETAS = {
  rosa: { nome: 'Rosa da loja', cores: {} },
  natal: { nome: 'Natal', cores: { pink: '#F0808A', 'pink-l': '#FFD3D3', 'pink-d': '#C9283A', butter: '#FFE08A', mint: '#7CCB98', sky: '#BFE3CF' } },
  verao: { nome: 'Verão', cores: { pink: '#FFA477', 'pink-l': '#FFDCC2', 'pink-d': '#D44A20', butter: '#FFE566', mint: '#7FDCC8', sky: '#8FD6FF' } },
  lilas: { nome: 'Lilás', cores: { pink: '#C3A2F2', 'pink-l': '#E6D8FF', 'pink-d': '#8A4FD0', butter: '#FFD3E8', mint: '#A9E3D0', sky: '#B5D0FF' } },
  ceu: { nome: 'Azul', cores: { pink: '#8CC4FF', 'pink-l': '#D2E8FF', 'pink-d': '#2470C9', butter: '#FFE07A', mint: '#9BE0C0', sky: '#C5DFFF' } },
};
export const LINK_WPP = 'https://wa.me/message/SSOZRCM6Q7IFG1';

const PADRAO = {
  whatsapp: '', instagram: 'babuche_storee', endereco: 'Av. Cora Coralina, 207', bairro: 'Jardim Amanda 2 · Hortolândia/SP', horario: '',
  entrega: { retirar: true, entregar: true, bairros: [], gratisAcima: null },
  pagamentos: [],
  aviso: { ligado: false, texto: '' },
  secoes: { vitrine: true, presente: true, festas: true },
  kits: [], kitsBotons: [], avaliacoes: [],
  textos: {}, fotos: {}, paleta: 'rosa', saudacao: '', pausa: { ligado: false, texto: '' },
  temas: [{ id: 'personagens', nome: 'Personagens' }, { id: 'nomes', nome: 'Nomes e letras' }, { id: 'pompons', nome: 'Pompons' }, { id: 'lacos', nome: 'Laços e flores' }],
  grades: {
    Infantil: ['21/22', '23/24', '25/26', '27/28', '29/30', '31/32', '33/34'],
    Adulto: ['35/36', '37/38', '39/40', '41/42', '43/44'],
  },
};
export function completarLoja(l = {}) {
  const p = structuredClone(PADRAO), out = { ...p, ...l };
  for (const k of ['entrega', 'aviso', 'pausa', 'secoes', 'textos', 'fotos', 'grades']) out[k] = { ...p[k], ...(l?.[k] || {}) };
  return out;
}

// valor da entrega; null = combinar no WhatsApp
export function frete(loja, receber, zona, total) {
  if (receber !== 'entrega') return 0;
  const b = loja.entrega.bairros.find(x => x.nome === zona);
  if (!b) return null;
  const g = loja.entrega.gratisAcima;
  return typeof g === 'number' && total >= g ? 0 : b.taxa;
}

export const usuarioInsta = v => String(v || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0].replace(/[^\w.]/g, '');
export const linkInsta = loja => `https://www.instagram.com/${usuarioInsta(loja.instagram) || 'babuche_storee'}/`;
export const linkMapa = loja => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${loja.endereco}, ${loja.bairro}`.replace(/ · /g, ', '))}`;
export const numeroWpp = v => { const d = String(v || '').replace(/\D/g, ''); return d && !(d.startsWith('55') && d.length >= 12) ? '55' + d : d; };
export const linkWpp = (loja, texto) => { const n = numeroWpp(loja.whatsapp); return n ? `https://wa.me/${n}${texto ? `?text=${encodeURIComponent(texto)}` : ''}` : LINK_WPP; };
export const lerNumeros = t => [...new Set(String(t).split(/[,;\n]/).map(x => x.trim()).filter(Boolean))];
