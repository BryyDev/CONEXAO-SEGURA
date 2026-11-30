// Camada de estatísticas agregadas da SSP-SP, não de ocorrências individuais.
// A página consome células H3 locais e agregações estaduais da base versionada.
// Não há um feed geográfico público confirmado com o mesmo formato agregado;
// por isso os dados são mantidos como instantâneo, sem inventar coordenadas.
function iniciarCamadaOcorrencias(mapa) {
  const painel = document.getElementById('mapa2-ocorrencias');
  const fonteTexto = document.getElementById('mapa2-ocorrencias-fonte');
  const status = document.getElementById('mapa2-ocorrencias-status');
  const legenda = painel.querySelector('.mapa2-ocorrencias-legenda');
  const filtros = painel.querySelectorAll('select');
  const dados = typeof dadosOcorrenciasCelular === 'undefined' ? null : dadosOcorrenciasCelular;
  const fonte = 'ocorrencias-celular';
  const camada2d = fonte + '-2d';
  const camada3d = fonte + '-3d';
  const borda = fonte + '-borda';
  const faixas = [
    { min: 5, cor: '#f6b56e', texto: '5–14' },
    { min: 15, cor: '#e96b63', texto: '15–39' },
    { min: 40, cor: '#ad264b', texto: '40+' },
  ];
  const faixasEstaduais = [
    { ...faixas[0], texto: '5–99' },
    { ...faixas[1], min: 100, texto: '100–499' },
    { ...faixas[2], min: 500, texto: '500+' },
  ];
  const cores = escala => ['step', ['get', 'total'], escala[0].cor, ...escala.slice(1).flatMap(faixa => [faixa.min, faixa.cor])];
  const cor = ['case', ['get', 'estadual'], cores(faixasEstaduais), cores(faixas)];
  const popup = new maplibregl.Popup({ maxWidth: '265px' });

  if (!dados) {
    fonteTexto.textContent = 'Base de ocorrências indisponível.';
    status.textContent = 'O mapa permanece disponível sem a camada de ocorrências.';
    return;
  }

  const origem = document.createElement('a');
  origem.href = 'https://www.ssp.sp.gov.br/estatistica/consultas';
  origem.target = '_blank';
  origem.rel = 'noopener noreferrer';
  origem.textContent = dados.fonte;
  const importacao = dados.atualizacao ? ' · Importado em ' + dados.atualizacao.split('-').reverse().join('/') : '';
  fonteTexto.append(origem, ' · ' + dados.periodo + ' · ' + dados.regiao + importacao);
  let estadual = mapa.getZoom() < 11;
  painel.querySelector('.mapa2-ocorrencias-estado').addEventListener('click', () => {
    mapa.fitBounds([[-53.25, -25.45], [-44.05, -19.70]], { padding: 35, maxZoom: 8 });
  });

  const vazio = { type: 'FeatureCollection', features: [] };
  mapa.addSource(fonte, { type: 'geojson', data: vazio });
  const antes = mapa.getStyle().layers.find(camada => camada.type === 'symbol')?.id;
  mapa.addLayer({
    id: camada2d, type: 'fill', source: fonte, minzoom: 4,
    paint: { 'fill-color': cor, 'fill-opacity': 0.55 },
  }, antes);
  mapa.addLayer({
    id: borda, type: 'line', source: fonte, minzoom: 4,
    paint: { 'line-color': cor, 'line-width': 1.4, 'line-opacity': 0.8 },
  }, antes);
  mapa.addLayer({
    id: camada3d, type: 'fill-extrusion', source: fonte, minzoom: 4,
    paint: {
      'fill-extrusion-color': cor, 'fill-extrusion-opacity': 0.68,
      'fill-extrusion-height': ['case', ['get', 'estadual'],
        ['interpolate', ['linear'], ['get', 'total'], 5, 100, 100, 420, 500, 1800, 3000, 5200],
        ['interpolate', ['linear'], ['get', 'total'], 5, 16, 40, 48, 120, 110],
      ],
    },
  }, antes);

  function atualizarModo() {
    const mostrar3d = painel.open && mapa.getPitch() >= 15;
    mapa.setLayoutProperty(camada2d, 'visibility', painel.open && !mostrar3d ? 'visible' : 'none');
    mapa.setLayoutProperty(borda, 'visibility', painel.open && !mostrar3d ? 'visible' : 'none');
    mapa.setLayoutProperty(camada3d, 'visibility', mostrar3d ? 'visible' : 'none');
  }

  function atualizarDados() {
    popup.remove();
    const chave = filtros[0].value + '_' + filtros[1].value;
    const features = [];
    const escala = estadual ? faixasEstaduais : faixas;
    const celulas = estadual ? dados.celulasEstaduais : dados.celulas;
    const escalaTexto = estadual ? 'visão estadual' : 'visão local';
    legenda.replaceChildren();
    for (const faixa of escala) {
      const item = document.createElement('span');
      const amostra = document.createElement('i');
      amostra.style.backgroundColor = faixa.cor;
      item.append(amostra, faixa.texto);
      legenda.append(item);
    }
    if (painel.open) {
      // Só desenha a seleção ativa e oculta contagens abaixo de cinco registros.
      for (const [idH3, anel, contagens] of celulas) {
        const total = contagens[chave];
        if (!total || total < 5) continue;
        features.push({ type: 'Feature', id: idH3, properties: { total, estadual }, geometry: { type: 'Polygon', coordinates: [anel] } });
      }
    }
    mapa.getSource(fonte).setData({ type: 'FeatureCollection', features });
    status.textContent = features.length
      ? `${features.length.toLocaleString('pt-BR')} hexágonos na ${escalaTexto} com pelo menos 5 boletins. Toque em um para ver o total.`
      : 'Nenhum hexágono atingiu 5 registros neste filtro.';
    atualizarModo();
  }

  for (const id of [camada2d, camada3d]) {
    mapa.on('click', id, evento => {
      const total = evento.features?.[0]?.properties.total;
      if (!total) return;
      const tipo = filtros[0].selectedOptions[0].textContent;
      const turno = filtros[1].selectedOptions[0].textContent;
      popup.setLngLat(evento.lngLat)
        .setText(`${total} boletins nesta área · ${tipo} · ${turno} · ${dados.periodo}`)
        .addTo(mapa);
    });
    mapa.on('mouseenter', id, () => { mapa.getCanvas().style.cursor = 'pointer'; });
    mapa.on('mouseleave', id, () => { mapa.getCanvas().style.cursor = ''; });
  }
  let em3d = mapa.getPitch() >= 15;
  mapa.on('pitch', () => {
    const proximo = mapa.getPitch() >= 15;
    if (proximo === em3d) return;
    em3d = proximo;
    atualizarModo();
  });
  mapa.on('zoom', () => {
    const ampla = mapa.getZoom() < 11;
    if (ampla === estadual) return;
    estadual = ampla;
    atualizarDados();
  });
  painel.addEventListener('toggle', () => {
    const opcaoZonas = document.querySelector('[data-camada="zonas"]');
    if (opcaoZonas) opcaoZonas.checked = painel.open;
    atualizarDados();
  });
  filtros.forEach(filtro => filtro.addEventListener('change', atualizarDados));
  atualizarDados();
}
