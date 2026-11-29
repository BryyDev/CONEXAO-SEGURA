// Recursos compartilhados: inicialização do MapLibre e busca de endereços/locais.
/**
 * Cria um mapa dentro do elemento indicado. A posição é sempre [longitude, latitude].
 * As opções de câmera podem ser ajustadas sem duplicar a configuração do MapLibre.
 * O mapa de notícias também reutiliza esta função; o mapa2 principal é inicializado
 * pelo controlador mapa2-app.js e não cria uma segunda instância neste arquivo.
 */
function criarMapa(
  container,
  center,
  zoom = 15,
  { tema = 'streets-v2-dark', inclinacao = 60, rotacao = -20 } = {},
) {
  const mapa = new maplibregl.Map({
    container,
    style: `https://api.maptiler.com/maps/${tema}/style.json?key=1210fmf60PURWzVOx1Ow`,
    center,
    zoom,
    pitch: inclinacao,
    bearing: rotacao,
  });

  // Permite girar e rotacionar o mapa com o mouse ou toque.
  mapa.dragRotate.enable();
  mapa.touchZoomRotate.enableRotation();

  mapa.on('load', () => {
    const camadas = mapa.getStyle().layers;

    camadas.forEach(camada => {
      if (camada.id.includes('building') && camada.type === 'fill-extrusion') {
        // Uniformiza a cor e a altura das construções 3D fornecidas pelo estilo.
        mapa.setPaintProperty(camada.id, 'fill-extrusion-color', '#1a1e23');
        mapa.setPaintProperty(camada.id, 'fill-extrusion-opacity', 0.95);
        mapa.setPaintProperty(camada.id, 'fill-extrusion-height', ['get', 'render_height']);
      }
    });
  });

  return mapa;
}

/**
 * Busca endereços e pontos de interesse no MapTiler, priorizando resultados do Brasil
 * em português. `proximity` recebe [longitude, latitude]; `limites` recebe
 * [oeste, sul, leste, norte]. `tipos` e `somenteEnderecos` restringem a categoria.
 * Retorna as feições GeoJSON encontradas e permite cancelar a consulta com `signal`.
 */
async function buscarSugestoesNoMapa(
  query,
  proximity,
  {
    autocomplete = true,
    signal,
    somenteEnderecos = false,
    limites,
    tipos,
    limite,
  } = {},
) {
  const url = new URL(
    `https://api.maptiler.com/geocoding/${encodeURIComponent(query)}.json`,
  );
  url.searchParams.set('key', '1210fmf60PURWzVOx1Ow');
  url.searchParams.set('language', 'pt');
  url.searchParams.set('country', 'br');
  url.searchParams.set('autocomplete', String(autocomplete));

  // Buscas locais ou por endereço recebem mais opções para distinguir resultados próximos.
  const maximoResultados = limite || (limites || somenteEnderecos ? 10 : 5);
  url.searchParams.set('limit', String(maximoResultados));
  if (limites) url.searchParams.set('bbox', limites.join(','));
  if (somenteEnderecos) url.searchParams.set('types', 'address');
  else if (tipos) url.searchParams.set('types', tipos);
  if (proximity) url.searchParams.set('proximity', proximity.join(','));

  const resposta = await fetch(url, { signal });
  if (!resposta.ok) throw new Error('Busca indisponível.');
  const resultado = await resposta.json();
  return (resultado.features || []).filter(
    lugar => Array.isArray(lugar.center) && lugar.center.length === 2,
  );
}

// Para um destino final, desliga o autocomplete e devolve apenas o melhor resultado.
async function buscarLugarNoMapa(query, proximity) {
  return (await buscarSugestoesNoMapa(query, proximity, { autocomplete: false }))[0];
}

if (document.getElementById('map')) {
  // Este bloco só existe na página de notícias, que contém a div #map.
  // mapa2.html usa o mesmo geocodificador, mas cria seu mapa no próprio controlador.
  const mapa = criarMapa('map', [-46.6228, -23.6861], 13);

  const formularioBusca = document.querySelector('#map-search-form');
  const campoBusca = document.querySelector('#map-search-input');
  const statusBusca = document.querySelector('#map-search-status');
  let marcadorBusca;

  formularioBusca.addEventListener('submit', async evento => {
    evento.preventDefault();

    const consulta = campoBusca.value.trim();
    if (!consulta) {
      statusBusca.textContent = 'Digite um lugar para procurar.';
      return;
    }

    statusBusca.textContent = 'Procurando...';
    try {
      const lugar = await buscarLugarNoMapa(consulta);
      if (!lugar || !lugar.center) {
        statusBusca.textContent = 'Nenhum lugar encontrado.';
        return;
      }

      marcadorBusca?.remove();
      marcadorBusca = new maplibregl.Marker()
        .setLngLat(lugar.center)
        .setPopup(new maplibregl.Popup().setText(lugar.place_name || lugar.text || consulta))
        .addTo(mapa);

      mapa.flyTo({
        center: lugar.center,
        zoom: 16,
        essential: true,
      });
      statusBusca.textContent = lugar.place_name || 'Lugar encontrado.';
    } catch (erro) {
      console.error('Erro ao procurar lugar:', erro);
      statusBusca.textContent = 'Não foi possível realizar a busca.';
    }
  });

  // Na página de notícias, tenta centralizar no usuário. Se a permissão for recusada,
  // a busca manual continua disponível e o erro aparece no status do formulário.
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      posicao => {
        const coordenadas = [posicao.coords.longitude, posicao.coords.latitude];
        mapa.flyTo({
          center: coordenadas,
          zoom: 16,
          pitch: 60,
          essential: true,
          duration: 3000,
        });
      },
      erro => {
        console.error('Erro ao obter localização:', erro);
        statusBusca.textContent =
          'Não foi possível obter sua localização. Verifique as permissões do navegador.';
      },
    );
  } else {
    statusBusca.textContent = 'Seu navegador não suporta geolocalização.';
  }
}
