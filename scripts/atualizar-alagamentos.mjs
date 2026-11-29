/**
 * Baixa o instantâneo público de alagamentos/inundações da GeoSampa e gera o
 * arquivo estático consumido pelo mapa. O WFS não habilita CORS para o navegador,
 * então a atualização é feita por quem mantém o site, fora da página pública.
 *
 * Execute: node scripts/atualizar-alagamentos.mjs
 * Valide sem gravar: node scripts/atualizar-alagamentos.mjs --dry-run
 */
import { rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const endpoint = 'https://wfs.geosampa.prefeitura.sp.gov.br/geoserver/geoportal/wfs';
const destino = fileURLToPath(new URL('../mapa2/js/mapa2-alagamentos-dados.js', import.meta.url));
const temporario = `${destino}.tmp`;
const seco = process.argv.includes('--dry-run');
const camadas = [
  { nome: 'geoportal:risco_ocorrencia_alagamento', tipo: 'alagamento' },
  { nome: 'geoportal:risco_ocorrencia_inundacao', tipo: 'inundacao' },
];

function dataIso(valor, campo) {
  const data = typeof valor === 'string' ? valor.slice(0, 10) : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    throw new Error(`A GeoSampa retornou uma data inválida no campo ${campo}.`);
  }
  return data;
}

async function baixarCamada(camada) {
  const parametros = new URLSearchParams({
    service: 'WFS',
    version: '2.0.0',
    request: 'GetFeature',
    typeNames: camada.nome,
    outputFormat: 'application/json',
    srsName: 'EPSG:4326',
    count: '1000',
  });
  const resposta = await fetch(`${endpoint}?${parametros}`, {
    signal: AbortSignal.timeout(20000),
  });
  if (!resposta.ok) {
    throw new Error(`A camada ${camada.nome} respondeu HTTP ${resposta.status}.`);
  }

  const resultado = await resposta.json();
  if (!Array.isArray(resultado.features)) {
    throw new Error(`A camada ${camada.nome} não retornou uma lista de feições.`);
  }
  const total = Number(resultado.numberMatched ?? resultado.totalFeatures);
  if (Number.isFinite(total) && total !== resultado.features.length) {
    throw new Error(`A camada ${camada.nome} foi truncada: esperados ${total}, recebidos ${resultado.features.length}.`);
  }
  if (!Number.isFinite(total) && resultado.features.length >= 1000) {
    throw new Error(`A camada ${camada.nome} pode estar truncada no limite de 1000 registros.`);
  }

  const cargas = [];
  const features = resultado.features.map(feature => {
    const [longitude, latitude] = feature.geometry?.coordinates || [];
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude) ||
      Math.abs(longitude) > 180 || Math.abs(latitude) > 85) {
      throw new Error(`A camada ${camada.nome} contém coordenadas fora de EPSG:4326.`);
    }

    const propriedades = feature.properties || {};
    cargas.push(dataIso(propriedades.dt_carga, 'dt_carga'));
    return {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [longitude, latitude] },
      properties: {
        tipo: camada.tipo,
        data: dataIso(propriedades.dt_ocorrencia, 'dt_ocorrencia'),
        area: String(propriedades.nm_subprefeitura || '').replace(/^[A-Z]{2}\s-\s/, ''),
      },
    };
  });
  return { features, cargas };
}

async function atualizar() {
  const camadasBaixadas = await Promise.all(camadas.map(async camada => ({
    tipo: camada.tipo,
    ...await baixarCamada(camada),
  })));
  const features = camadasBaixadas.flatMap(camada => camada.features);
  if (!features.length) throw new Error('A GeoSampa não retornou nenhum registro.');

  const datas = features.map(feature => feature.properties.data).sort();
  const cargas = camadasBaixadas.flatMap(camada => camada.cargas).sort();
  const dados = {
    fonte: 'GeoSampa · SIGRC (WFS)',
    atualizacao: cargas[cargas.length - 1],
    inicio: datas[0],
    fim: datas[datas.length - 1],
    pontos: { type: 'FeatureCollection', features },
  };
  const contagens = Object.fromEntries(
    camadasBaixadas.map(camada => [camada.tipo, camada.features.length]),
  );

  if (seco) {
    console.log(`GeoSampa validada: ${features.length} registros (${contagens.alagamento} alagamentos, ${contagens.inundacao} inundações).`);
    console.log(`Período: ${dados.inicio} a ${dados.fim}; última carga: ${dados.atualizacao}. Nenhum arquivo foi alterado.`);
    return;
  }

  const conteudo = [
    '// Instantâneo oficial da GeoSampa; atualize com node scripts/atualizar-alagamentos.mjs.',
    `const dadosAlagamentosCapital = ${JSON.stringify(dados)};`,
    '',
  ].join('\n');
  await writeFile(temporario, conteudo, 'utf8');
  await rename(temporario, destino);
  console.log(`Atualizados ${features.length} registros em ${destino}.`);
  console.log(`Período: ${dados.inicio} a ${dados.fim}; última carga: ${dados.atualizacao}.`);
}

atualizar().catch(async erro => {
  console.error('Não foi possível atualizar os dados da GeoSampa:', erro);
  try {
    const { unlink } = await import('node:fs/promises');
    await unlink(temporario);
  } catch (erroLimpeza) {
    if (erroLimpeza.code !== 'ENOENT') {
      console.error('Também não foi possível limpar o arquivo temporário:', erroLimpeza);
    }
  }
  process.exitCode = 1;
});
