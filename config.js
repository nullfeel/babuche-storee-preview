// Conexão com o banco. A chave é a pública: quem protege os dados são as permissões do banco.
// No computador de desenvolvimento (localhost) e nos testes vale o modo demonstração, pra nunca mexer na loja de verdade.
const local = ['localhost', '127.0.0.1', undefined].includes(globalThis.location?.hostname);
export const CONFIG = {
  supabaseUrl: local ? '' : 'https://uqpyooldyothnkgcafyn.supabase.co',
  supabaseKey: local ? '' : 'sb_publishable_qlei_riW0D7KjDQlPY4Vsg_pTz6LEwV',
};
