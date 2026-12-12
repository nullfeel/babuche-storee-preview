// Catálogo da loja (botons, vitrine e preços), lido pelo site e editado pelo painel.
// Com o Supabase configurado em config.js, os dados ficam na nuvem.
// Sem configuração, roda em "modo demonstração": parte do catálogo inicial e salva no próprio aparelho (IndexedDB).
import { CONFIG } from './config.js';
import { completarLoja } from './loja.js';

const ROOT = new URL('./', import.meta.url);
export const TIPOS = {
  emb: { label: 'Emborrachado', curto: 'emborrachado' },
  '3d': { label: '3D', curto: '3D' },
  ouro: { label: 'Dourado e strass', curto: 'dourado' },
};
export const live = !!(CONFIG.supabaseUrl && CONFIG.supabaseKey);
export const mode = live ? 'nuvem' : 'demo';

// caminho relativo (catálogo inicial) vira URL a partir da raiz do site
export const fotoUrl = f => (!f ? '' : /^(https?:|data:|blob:)/.test(f) ? f : new URL(f, ROOT).href);
export const precoDe = (pin, precos) => (pin.preco ?? precos[pin.tipo] ?? 0);

async function seed() {
  const r = await fetch(new URL('data/catalogo.json', ROOT));
  return r.json();
}
const byOrder = (a, b) => (a.ordem ?? 0) - (b.ordem ?? 0);

// completa dados antigos (sem modelos/combos) com os da semente; lista vazia salva pela dona é respeitada
export function normalizar(d, semente) {
  return {
    ...d,
    precos: { ...(semente.precos || {}), ...(d.precos || {}) },
    loja: completarLoja({ ...(semente.loja || {}), ...(d.loja || {}) }),
    pins: d.pins || [],
    posts: d.posts || [],
    modelos: [...(d.modelos ?? semente.modelos ?? [])].sort(byOrder),
    combos: [...(d.combos ?? semente.combos ?? [])],
  };
}

/* ---------------- demonstração (IndexedDB) ---------------- */
const IDB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      const q = indexedDB.open('babuche-demo', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('kv');
      q.onsuccess = () => res((this.db = q.result));
      q.onerror = () => rej(q.error);
    });
  },
  async get(k) { const db = await this.open(); return new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
  async set(k, v) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); },
};
const blobToDataUrl = b => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

async function demoData() {
  let d = null;
  try { d = await IDB.get('catalogo'); } catch { /* sem IndexedDB: só leitura */ }
  return d || seed();
}

/* ---------------- nuvem (Supabase) ---------------- */
let sb = null;
async function client() {
  if (sb) return sb;
  // a biblioteca mora no próprio site e só o painel carrega
  if (!window.supabase) await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = new URL('lib/supabase.js', ROOT).href; s.onload = ok; s.onerror = () => { s.remove(); erro(new Error('biblioteca do banco')); }; document.head.append(s); });
  sb ||= window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey);
  return sb;
}
async function rest(path) {
  const r = await fetch(`${CONFIG.supabaseUrl}/rest/v1/${path}`, { headers: { apikey: CONFIG.supabaseKey, ...(CONFIG.supabaseKey.startsWith('eyJ') && { Authorization: `Bearer ${CONFIG.supabaseKey}` }) }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`Supabase ${r.status}`);
  return r.json();
}

/* ---------------- leitura pública (site) ---------------- */
// o site só vê o que está ligado; combo de pares de um modelo apagado ou escondido some junto
export function publico(d) {
  const modelos = d.modelos.filter(m => m.ativo).map(m => (m.cores ? { ...m, cores: m.cores.filter(c => !c.esgotada) } : m)), ids = new Set(modelos.map(m => m.id));
  return { ...d, modelos, combos: d.combos.filter(c => c.ativo && (c.tipo !== 'pares' || c.alvo === 'todos' || ids.has(c.alvo))) };
}
export async function loadCatalog() {
  try {
    if (live) {
      const [pins, posts, aj] = await Promise.all([
        rest('pins?select=*&ativo=eq.true&order=ordem.asc'),
        rest('posts?select=*&ativo=eq.true&order=ordem.asc'),
        rest('ajustes?select=precos,loja,modelos,combos&id=eq.1'),
      ]);
      const a = aj[0] || {};
      const d = { precos: a.precos, loja: a.loja, modelos: a.modelos ?? undefined, combos: a.combos ?? undefined, pins, posts };
      try { localStorage.setItem('babuche-catalogo', JSON.stringify(d)); } catch { /* sem espaço ou modo privado */ }
      return publico(normalizar(d, await seed()));
    }
    const d = normalizar(await demoData(), await seed());
    return publico({ ...d, pins: d.pins.filter(p => p.ativo).sort(byOrder), posts: d.posts.filter(p => p.ativo).sort(byOrder) });
  } catch (e) {
    console.warn('Catálogo: usando o inicial.', e);
    const s = await seed();
    // banco fora do ar: vale a última versão que este aparelho viu
    try { const u = live && JSON.parse(localStorage.getItem('babuche-catalogo')); if (u) return publico(normalizar(u, s)); } catch { /* sem cópia */ }
    return publico(normalizar(s, s));
  }
}

/* ---------------- painel ---------------- */
// Falha de rede ou do servidor (5xx) costuma passar sozinha: tenta mais 2 vezes antes de avisar.
const passageiro = e => !e.status || e.status >= 500 || /fetch|network|retryable/i.test(`${e.name} ${e.message}`);
export async function entrarComTentativas(tentar, { tentativas = 3, espera = 1500 } = {}) {
  let erro;
  for (let i = 0; i < tentativas; i++) {
    if (i) await new Promise(r => setTimeout(r, espera * i));
    try { ({ error: erro } = await tentar()); } catch (e) { erro = e; }
    if (!erro) return;
    if (!passageiro(erro)) break;
  }
  if (/invalid/i.test(erro.message)) throw new Error('E-mail ou senha incorretos.');
  if (passageiro(erro)) throw new Error('Sem conexão com o servidor agora. Confira a internet e tente de novo daqui a pouquinho.');
  throw new Error('Não deu pra entrar. Confira o e-mail e a senha e tente de novo.');
}

export function validarSenha(nova, repetida) {
  if (!nova || nova.length < 6) return 'A senha precisa ter pelo menos 6 letras ou números.';
  if (nova !== nova.trim()) return 'Tire o espaço do começo ou do fim da senha.';
  if (nova !== repetida) return 'As duas senhas não estão iguais.';
  return '';
}
export function erroSenha(e) {
  const m = `${e?.name || ''} ${e?.message || ''}`;
  if (/different from the old/i.test(m)) return 'Essa já é a sua senha. Escolha uma diferente.';
  if (/session|jwt|expired/i.test(m)) return 'Seu acesso venceu. Saia, entre de novo e tente outra vez.';
  if (passageiro(e || {})) return 'Sem conexão com o servidor agora. Confira a internet e tente de novo.';
  if (/weak|short|characters/i.test(m)) return 'Essa senha é fraca demais. Use uma mais comprida.';
  return 'Não deu pra trocar a senha. Tente de novo.';
}

export const auth = {
  async trocarSenha(nova) {
    if (!live) return;
    let r;
    try { r = await (await client()).auth.updateUser({ password: nova }); } catch (e) { throw new Error(erroSenha(e)); }
    if (r.error) throw new Error(erroSenha(r.error));
  },
  async session() {
    if (!live) return { demo: true };
    const { data } = await (await client()).auth.getSession();
    return data.session;
  },
  async signIn(email, password) {
    const c = await client();
    await entrarComTentativas(() => c.auth.signInWithPassword({ email, password }));
  },
  async signOut() { if (live) await (await client()).auth.signOut(); },
};

// lista completa (inclui ocultos)
export async function listAll() {
  if (live) {
    const c = await client();
    const [p, q, a] = await Promise.all([
      c.from('pins').select('*').order('ordem'),
      c.from('posts').select('*').order('ordem'),
      c.from('ajustes').select('precos,loja,modelos,combos').eq('id', 1).maybeSingle(),
    ]);
    for (const r of [p, q, a]) if (r.error) throw r.error;
    const x = a.data || {};
    return normalizar({ precos: x.precos, loja: x.loja, modelos: x.modelos ?? undefined, combos: x.combos ?? undefined, pins: p.data, posts: q.data }, await seed());
  }
  const d = normalizar(structuredClone(await demoData()), await seed());
  d.pins.sort(byOrder); d.posts.sort(byOrder);
  return d;
}

export async function uploadFoto(blob, pasta) { return upload(blob, pasta); }
async function upload(blob, pasta) {
  if (!live) return blobToDataUrl(blob);
  const c = await client();
  const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
  const path = `${pasta}/${uid()}.${ext}`;
  const { error } = await c.storage.from('fotos').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw error;
  return c.storage.from('fotos').getPublicUrl(path).data.publicUrl;
}

async function removeFile(url) {
  if (!live || !url || !url.includes('/storage/v1/object/public/fotos/')) return;
  const path = decodeURIComponent(url.split('/object/public/fotos/')[1]);
  await (await client()).storage.from('fotos').remove([path]);
}

// kind: 'pins' | 'posts'
export async function saveItem(kind, item, blob) {
  const it = { ...item };
  const old = it.foto;
  if (blob) it.foto = await upload(blob, kind);
  if (live) {
    const c = await client();
    if (!it.id) {
      delete it.id;
      if (it.ordem == null) {
        const { data } = await c.from(kind).select('ordem').order('ordem', { ascending: false }).limit(1);
        it.ordem = (data?.[0]?.ordem ?? -1) + 1;
      }
    }
    const { data, error } = await c.from(kind).upsert(it).select().single();
    if (error) throw error;
    if (blob && old && old !== it.foto) removeFile(old).catch(() => {});
    return data;
  }
  const d = await listAll();
  const list = d[kind];
  if (!it.id) { it.id = uid(); it.ordem = list.reduce((m, x) => Math.max(m, x.ordem ?? 0), -1) + 1; list.push(it); }
  else list.splice(list.findIndex(x => x.id === it.id), 1, it);
  await IDB.set('catalogo', d);
  return it;
}

export async function deleteItem(kind, item) {
  if (live) {
    const { error } = await (await client()).from(kind).delete().eq('id', item.id);
    if (error) throw error;
    await removeFile(item.foto).catch(() => {});
    return;
  }
  const d = await listAll();
  d[kind] = d[kind].filter(x => x.id !== item.id);
  await IDB.set('catalogo', d);
}

// vários de uma vez (mostrar, esconder, mudar preço)
export async function saveMany(kind, itens) {
  if (live) {
    const { error } = await (await client()).from(kind).upsert(itens);
    if (error) throw error;
    return;
  }
  const d = await listAll(), novo = new Map(itens.map(i => [i.id, i]));
  d[kind] = d[kind].map(x => novo.get(x.id) || x);
  await IDB.set('catalogo', d);
}

// volta uma cópia baixada no painel (só no modo demonstração)
export async function restaurar(texto) {
  const d = JSON.parse(texto);
  if (!['pins', 'posts', 'modelos', 'combos'].every(k => Array.isArray(d?.[k])) || !d.precos) throw new Error('arquivo');
  await IDB.set('catalogo', d);
}

// recebe os ids na nova ordem
export async function reorder(kind, ids) {
  if (live) {
    const c = await client();
    const res = await Promise.all(ids.map((id, i) => c.from(kind).update({ ordem: i }).eq('id', id)));
    const bad = res.find(r => r.error);
    if (bad) throw bad.error;
    return;
  }
  const d = await listAll();
  d[kind].forEach(x => (x.ordem = ids.indexOf(x.id)));
  await IDB.set('catalogo', d);
}

export async function saveAjustes(precos, loja) {
  if (live) {
    const { error } = await (await client()).from('ajustes').upsert({ id: 1, precos, loja });
    if (error) throw error;
    return;
  }
  const d = await listAll();
  d.precos = precos; d.loja = loja;
  await IDB.set('catalogo', d);
}

// listas inteiras de modelos e de combos (ficam em ajustes, linha 1)
async function salvarLista(chave, lista) {
  if (live) {
    const { error } = await (await client()).from('ajustes').upsert({ id: 1, [chave]: lista });
    if (error) throw error;
    return;
  }
  const d = await listAll();
  d[chave] = lista;
  await IDB.set('catalogo', d);
}
export const saveModelos = modelos => salvarLista('modelos', modelos);
export const saveCombos = combos => salvarLista('combos', combos);

// cópia de tudo num arquivo (as fotos do modo demonstração vão junto)
export const exportar = async () => new Blob([JSON.stringify(await listAll(), null, 1)], { type: 'application/json' });

export async function resetDemo() {
  if (!live) await IDB.set('catalogo', await seed());
}
