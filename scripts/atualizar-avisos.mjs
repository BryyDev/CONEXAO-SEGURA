import { writeFile, rename } from 'node:fs/promises';

const destino = new URL('../mapa2/avisos-oficiais.json', import.meta.url); // Publica no mesmo domínio do mapa.
const temporario = new URL(destino.href + '.tmp'); // Evita publicar um arquivo incompleto.
const enel = 'https://www.enel.com.br/bin/enel/servlet/ocorrencias?site=pt-saopaulo';
const geosampa = 'https://wfs.geosampa.prefeitura.sp.gov.br/geoserver/geoportal/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=geoportal:controle_uso_via_publica_geoinfra&outputFormat=application/json&srsName=EPSG:4326';

async function ler(url) {
  const resposta = await fetch(url, { signal: AbortSignal.timeout(25000) }); // Limita o tempo de cada fonte.
  if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
  return resposta.json();
}

const [energia, obras] = await Promise.allSettled([
  ler(enel).then(({ meta, data }) => {
    const partes = /^(\d\d)\/(\d\d)\/(\d{4}) (\d\d:\d\d:\d\d)$/.exec(meta?.lastUpdate);
    if (!partes || !Array.isArray(data) || !data.length) throw new Error('Boletim inválido');
    const [, dia, mes, ano, hora] = partes;
    return { data: `${ano}-${mes}-${dia}T${hora}-03:00`, municipios: data.flatMap(item =>
      typeof item.municipio === 'string' && Number.isInteger(item.totalItems) && item.totalItems >= 0
        ? [{ nome: item.municipio, ocorrencias: item.totalItems }] : []) };
  }),
  ler(geosampa).then(({ features, numberMatched }) => {
    if (!Array.isArray(features) || features.length !== numberMatched) throw new Error('Carga incompleta');
    const data = features.map(item => item.properties?.dt_carga?.slice(0, 10)).filter(Boolean).sort().at(-1);
    const recente = Date.now() - Date.parse(data) < 7 * 86400000; // Descarta pontos de cargas antigas.
    return { data, pontos: (recente ? features : []).flatMap(({ geometry, properties }) =>
      geometry?.type === 'Point' && geometry.coordinates.every(Number.isFinite) &&
      properties?.tx_status_obra === 'INFORMADA' && properties.dt_carga?.slice(0, 10) === data
        ? [{ coordenadas: geometry.coordinates, tipo: properties.tx_tipo_obra, responsavel: properties.nm_permissionaria }] : []) };
  }),
]);

const dados = { energia: energia.value ?? null, obras: obras.value ?? null }; // Registra indisponibilidade por fonte.
for (const resultado of [energia, obras]) if (resultado.status === 'rejected') console.error(resultado.reason);
if (!dados.energia && !dados.obras) throw new Error('Fontes indisponíveis');
await writeFile(temporario, JSON.stringify(dados) + '\n');
await rename(temporario, destino);
