import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = fileURLToPath(new URL('../', import.meta.url));
async function listar(pasta) {
  const arquivos = [];
  for (const item of await readdir(pasta,{withFileTypes:true})) {
    if (['.git','node_modules'].includes(item.name)) continue;
    const caminho = resolve(pasta,item.name);
    if (item.isDirectory()) arquivos.push(...await listar(caminho));
    else if (item.name.endsWith('.html')) arquivos.push(caminho);
  }
  return arquivos;
}
let alterados=0;
for (const arquivo of await listar(raiz)) {
  let html = await readFile(arquivo,'utf8');
  const original=html;
  const referencias=[...html.matchAll(/((?:src|href)=")([^"]+)(")/g)];
  for (const [trecho,inicio,endereco,fim] of referencias) {
    if (/^(?:[a-z]+:|\/\/)/i.test(endereco)) continue;
    const caminho=endereco.split(/[?#]/)[0];
    if (!/\.(?:js|css)$/.test(caminho)) continue;
    let conteudo;
    try { conteudo=await readFile(resolve(dirname(arquivo),decodeURIComponent(caminho))); } catch { continue; }
    const hash=createHash('sha256').update(conteudo).digest('hex').slice(0,10);
    html=html.replace(trecho,inicio+caminho+'?v='+hash+fim);
  }
  if (html!==original) { await writeFile(arquivo,html); alterados++; }
}
console.log(alterados+' páginas atualizadas com versões dos arquivos locais.');
