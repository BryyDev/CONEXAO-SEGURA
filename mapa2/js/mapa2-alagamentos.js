// Camada de alagamentos:
// - Os pontos são um instantâneo local da GeoSampa; atualize-o com scripts/atualizar-alagamentos.mjs.
// - O WFS oficial não permite fetch no navegador (sem CORS); a página é estática e não tem backend.
// - As áreas suscetíveis vêm do serviço do SGB. Nenhuma dessas fontes é um alerta ao vivo.
function iniciarCamadaAlagamentos(mapa) {
  const painel = document.getElementById('mapa2-alagamentos');
  const status = document.getElementById('mapa2-alagamentos-status');
  const mostrarPontos = painel.querySelector('[name="pontos-alagamento"]');
  const mostrarAreas = painel.querySelector('[name="areas-inundacao"]');
  const pontoId = 'pontos-alagamento-capital';
  const areaId = 'areas-inundacao-sp';
  const dados = dadosAlagamentosCapital;
  const vazio = { type: 'FeatureCollection', features: [] };
  const popup = new maplibregl.Popup({ maxWidth: '275px' });
  const antes = mapa.getStyle().layers.find(camada => camada.type === 'symbol')?.id;
  const dataPublicada = document.getElementById('mapa2-alagamentos-data');
  const formatoData = data => data && /^\d{4}-\d{2}-\d{2}$/.test(data)
    ? data.split('-').reverse().join('/')
    : 'Data indisponível';
  const pontos = dados.pontos;
  const origemPontos = `GeoSampa · carga ${formatoData(dados.atualizacao)}`;
  let consulta;
  dataPublicada.textContent =
    `Registros históricos; não são alertas em tempo real. Fonte: ${origemPontos}.`;

  mapa.addSource(areaId, { type: 'geojson', data: vazio });
  mapa.addSource(pontoId, { type: 'geojson', data: pontos });
  mapa.addLayer({
    id: areaId, type: 'fill', source: areaId, layout: { visibility: 'none' },
    paint: {
      'fill-color': ['match', ['get', 'classe'], 'Alta', '#007dbb', 'Média', '#34b5d4', '#79d3ea'],
      'fill-opacity': 0.5,
      'fill-outline-color': '#12577f',
    },
  }, antes);
  mapa.addLayer({
    id: pontoId, type: 'circle', source: pontoId, layout: { visibility: 'none' }, minzoom: 8,
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 3, 12, 5, 16, 8],
      'circle-color': ['match', ['get', 'tipo'], 'inundacao', '#483db7', '#007dbb'],
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 1.5,
    },
  });

  function resumirPontos() {
    if (!mostrarPontos.checked) return '';
    const { oeste, leste, sul, norte } = limitesVisiveis();
    const visiveis = pontos.features.filter(({ geometry: { coordinates: [lng, lat] } }) =>
      lng >= oeste && lng <= leste && lat >= sul && lat <= norte).length;
    const datas = pontos.features
      .map(feature => feature.properties.data)
      .filter(data => /^\d{4}-\d{2}-\d{2}$/.test(data || ''))
      .sort();
    const periodo = datas.length
      ? `${formatoData(datas[0])} a ${formatoData(datas[datas.length - 1])}`
      : `${formatoData(dados.inicio)} a ${formatoData(dados.fim)}`;
    return `${visiveis} registros históricos da capital no recorte · ${periodo} · ${origemPontos}. `;
  }

  // O recorte visível filtra os pontos carregados do instantâneo local.
  function limitesVisiveis() {
    const limites = mapa.getBounds();
    return { oeste: limites.getWest(), leste: limites.getEast(), sul: limites.getSouth(), norte: limites.getNorth() };
  }

  async function atualizarCamada() {
    consulta?.abort();
    popup.remove();
    const pontosAtivos = painel.open && mostrarPontos.checked;
    const areasAtivas = painel.open && mostrarAreas.checked;
    mapa.setLayoutProperty(pontoId, 'visibility', pontosAtivos ? 'visible' : 'none');
    mapa.setLayoutProperty(areaId, 'visibility', areasAtivas ? 'visible' : 'none');
    mapa.getSource(areaId).setData(vazio);
    if (!painel.open) return;

    const resumo = resumirPontos();
    if (!areasAtivas) {
      status.textContent = resumo || 'Ative uma das opções acima.';
      return;
    }
    if (mapa.getZoom() < 10) {
      status.textContent = resumo + 'Aproxime o mapa para ver as áreas suscetíveis.';
      return;
    }

    const { oeste, leste, sul, norte } = limitesVisiveis();
    const geometria = [oeste, sul, leste, norte].map(valor => valor.toFixed(5)).join(',');
    const parametros = new URLSearchParams({
      where: "uf='SP'", geometry: geometria, geometryType: 'esriGeometryEnvelope',
      inSR: '4326', outSR: '4326', outFields: 'classe,municipio,ano',
      maxAllowableOffset: '0.00008', resultRecordCount: '5000', f: 'geojson',
    });
    const controlador = new AbortController();
    consulta = controlador;
    status.textContent = resumo + 'Consultando áreas suscetíveis…';
    try {
      const url = 'https://geoportal.sgb.gov.br/server/rest/services/gestaoterritorial/inundacao/FeatureServer/0/query';
      const resposta = await fetch(url + '?' + parametros, {
        signal: AbortSignal.any([controlador.signal, AbortSignal.timeout(12000)]),
      });
      if (!resposta.ok) throw new Error('Serviço indisponível');
      const resultado = await resposta.json();
      if (controlador.signal.aborted) return;
      if (!Array.isArray(resultado.features)) throw new Error('Resposta inválida');
      mapa.getSource(areaId).setData(resultado);
      status.textContent = resumo + (resultado.features.length
        ? 'Toque numa marca ou área para ver os detalhes.'
        : 'Sem áreas de suscetibilidade cadastradas neste recorte.');
      if (resultado.properties?.exceededTransferLimit || resultado.features.length >= 5000) {
        status.textContent = resumo + 'Aproxime para ver todas as áreas cadastradas neste recorte.';
      }
    } catch {
      if (!controlador.signal.aborted) status.textContent = resumo + 'O serviço de áreas suscetíveis está indisponível.';
    }
  }

  mapa.on('click', evento => {
    if (!painel.open) return;
    const [feature] = mapa.queryRenderedFeatures(evento.point, { layers: [pontoId, areaId] });
    if (!feature) return;
    const dadosPonto = feature.properties;
    const texto = feature.layer.id === pontoId
      ? `${dadosPonto.tipo === 'inundacao' ? 'Inundação' : 'Alagamento'} registrado · ${formatoData(dadosPonto.data)} · ${dadosPonto.area || 'São Paulo'} · GeoSampa`
      : `Suscetibilidade ${(dadosPonto.classe || 'sem classificação').toLowerCase()} · ${dadosPonto.municipio || 'São Paulo'}${dadosPonto.ano ? ' · levantamento de ' + dadosPonto.ano : ''} · SGB`;
    popup.setLngLat(evento.lngLat).setText(texto).addTo(mapa);
  });
  painel.querySelector('#mapa2-ver-alagamentos').addEventListener('click', () => {
    mostrarPontos.checked = true;
    mapa.fitBounds([[-46.86, -23.75], [-46.36, -23.38]], { padding: 35, maxZoom: 11 });
    atualizarCamada();
  });
  painel.addEventListener('toggle', atualizarCamada);
  mostrarPontos.addEventListener('change', atualizarCamada);
  mostrarAreas.addEventListener('change', atualizarCamada);
  mapa.on('moveend', () => { if (painel.open) atualizarCamada(); });
  atualizarCamada();
}
