import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const entrada = process.argv[2];
const dryRun = process.argv.includes('--dry-run');
if (!entrada) throw new Error('Uso: node scripts/configurar-publicacao.mjs https://seu-dominio/caminho/ [--dry-run]');
const base = new URL(entrada);
if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash || ['localhost','127.0.0.1','[::1]'].includes(base.hostname)) {
  throw new Error('Informe a URL pública HTTPS, sem credenciais, parâmetros ou fragmento.');
}
if (!base.pathname.endsWith('/')) base.pathname += '/';
const raiz = new URL('../', import.meta.url);
const paginas = ['index.html','pages/noticias.html','pages/ferramentas.html','pages/SobreNós.html','pages/contato.html','pages/mapa2.html','pages/termos.html','pages/privacidade.html','pages/orientacoes.html','pages/acessibilidade.html'];
const escape = valor => valor.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
for (const pagina of paginas) {
  const arquivo = new URL(pagina, raiz);
  let html = await readFile(arquivo, 'utf8');
  html = html.replace(/\s*<!-- publicacao-social -->[\s\S]*?<!-- fim-publicacao-social -->\s*/g,'\n');
  const titulo = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1].trim() || 'Conexão Segura';
  const descricao = html.match(/<meta name="description" content="([^"]*)"/i)?.[1] || 'Notícias da comunidade, mapas e planejamento de trajetos. Confira as fontes e os limites das informações.';
  const canonical = new URL(pagina === 'index.html' ? './' : pagina, base).href;
  const imagem = new URL('assets/index/background-desktop.png', base).href;
  const bloco = `<!-- publicacao-social -->
<link rel="canonical" href="${escape(canonical)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Conexão Segura">
<meta property="og:title" content="${titulo}">
<meta property="og:description" content="${descricao}">
<meta property="og:url" content="${escape(canonical)}">
<meta property="og:image" content="${escape(imagem)}">
<meta property="og:image:alt" content="Conexão Segura: informação para planejar seus caminhos">
<meta name="twitter:card" content="summary_large_image">
<!-- fim-publicacao-social -->`;
  if (!dryRun) await writeFile(arquivo, html.replace('</head>',bloco+'\n</head>'));
  console.log((dryRun ? 'Prévia: ' : 'Atualizado: ') + canonical);
}
console.log('Retornos de autenticação a cadastrar no Supabase:');
for (const path of ['pages/login.html','pages/password.html']) console.log(new URL(path,base).href);
console.log('Raiz local: '+fileURLToPath(raiz));
