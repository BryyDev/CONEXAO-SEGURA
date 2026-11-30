// Compara a iluminação cadastrada no OpenStreetMap para as rotas alternativas.
// A cobertura pode estar incompleta ou desatualizada; não é uma medida de segurança garantida.
const cacheIluminacao = new Map();

function chaveTrecho(a, b) {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

async function consultarIluminacao(rotas) {
  // Limita a área para proteger o serviço comunitário e evitar consultas muito grandes.
  let sul = Infinity;
  let oeste = Infinity;
  let norte = -Infinity;
  let leste = -Infinity;
  for (const rota of rotas) {
    for (const [lng, lat] of rota.geometry.coordinates) {
      sul = Math.min(sul, lat);
      oeste = Math.min(oeste, lng);
      norte = Math.max(norte, lat);
      leste = Math.max(leste, lng);
    }
  }
  if (norte - sul > 0.08 || leste - oeste > 0.08) {
    throw new Error('Área extensa para a consulta de iluminação.');
  }
  // Arredonda a área consultada, sem enviar os endereços ou a rota ao Overpass.
  const minimo = valor => (Math.floor(valor * 100) / 100 - 0.001).toFixed(3);
  const maximo = valor => (Math.ceil(valor * 100) / 100 + 0.001).toFixed(3);
  const limites = [minimo(sul), minimo(oeste), maximo(norte), maximo(leste)].join(',');
  const salvo = cacheIluminacao.get(limites);
  if (salvo && Date.now() - salvo.horario < 5 * 60 * 1000) return salvo.indice;
  const consulta = `[out:json][timeout:8];way["highway"]["lit"~"^(yes|no)$"](${limites});out body;`;
  const url = 'https://ovp.dresel.systems/api-sa/interpreter?' + new URLSearchParams({ data: consulta });
  const resposta = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!resposta.ok) throw new Error('Consulta de iluminação indisponível.');
  const dados = await resposta.json();
  if (dados.remark || !Array.isArray(dados.elements)) throw new Error('Consulta de iluminação incompleta.');

  const indice = new Map();
  for (const via of dados.elements) {
    const luz = via.tags?.lit;
    if (!via.nodes || (luz !== 'yes' && luz !== 'no')) continue;
    for (let i = 1; i < via.nodes.length; i++) {
      const chave = chaveTrecho(via.nodes[i - 1], via.nodes[i]);
      const anterior = indice.get(chave);
      indice.set(chave, anterior && anterior !== luz ? 'conflito' : luz);
    }
  }
  cacheIluminacao.delete(limites);
  if (cacheIluminacao.size >= 8) cacheIluminacao.delete(cacheIluminacao.keys().next().value);
  cacheIluminacao.set(limites, { horario: Date.now(), indice });
  return indice;
}

function medirIluminacao(rota, indice) {
  // A anotação do roteador liga cada trecho da rota aos segmentos OSM consultados.
  let iluminados = 0;
  let semLuz = 0;
  for (const { annotation } of rota.legs || []) {
    const { nodes, distance } = annotation || {};
    if (!nodes || !distance || nodes.length !== distance.length + 1) continue;
    for (let i = 0; i < distance.length; i++) {
      const luz = indice.get(chaveTrecho(nodes[i], nodes[i + 1]));
      if (luz === 'yes') iluminados += distance[i];
      if (luz === 'no') semLuz += distance[i];
    }
  }
  const total = Math.max(rota.distance, iluminados + semLuz);
  if (!total) return { rota, cobertura: 0, minimo: 0, maximo: 1 };
  return { rota, cobertura: (iluminados + semLuz) / total, minimo: iluminados / total, maximo: 1 - semLuz / total };
}

async function compararIluminacaoRotas(rotas) {
  const rotaPadrao = rotas[0];
  if (rotas.length < 2) {
    return { rota: rotaPadrao, mensagem: 'O serviço retornou uma única rota. Não foi possível comparar a iluminação.' };
  }
  try {
    const indice = await consultarIluminacao(rotas);
    const medidas = rotas.map(rota => medirIluminacao(rota, indice));
    const melhor = medidas.find(candidata =>
      candidata.cobertura >= 0.6 &&
      medidas.every(outra => outra === candidata ||
        (outra.cobertura >= 0.6 && candidata.minimo > outra.maximo + 0.03)),
    );
    if (melhor) {
      const percentual = Math.floor(melhor.minimo * 100);
      return {
        rota: melhor.rota,
        mensagem: `Preferida por iluminação: ${percentual}% do trajeto está marcado como iluminado no OpenStreetMap. A iluminação é só um dos fatores de segurança.`,
      };
    }
    return { rota: rotaPadrao, mensagem: 'Iluminação inconclusiva: os dados não distinguem as rotas. Exibindo a rota padrão.' };
  } catch {
    return { rota: rotaPadrao, mensagem: 'Não foi possível consultar a iluminação nesta área. Exibindo a rota padrão.' };
  }
}
