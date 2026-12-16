// Recursos compartilhados: inicialização do MapLibre e busca de endereços/locais.
// Lê um ponto explícito sem enviar links/coordenadas ao geocodificador.
// O centro da câmera (@lat,lng) não identifica o imóvel selecionado.
function interpretarPontoMapa(entrada) {
  const texto = entrada.trim();
  const numero = '[-+]?\\d+(?:\\.\\d+)?';
  const par = new RegExp('^(' + numero + ')\\s*,\\s*(' + numero + ')$');
  function ponto(valor) {
    const valores = valor.match(par);
    if (!valores) return undefined;
    const latitude = Number(valores[1]);
    const longitude = Number(valores[2]);
    if (Math.abs(latitude) > 85 || Math.abs(longitude) > 180) {
      throw new Error('Coordenadas inválidas. Use latitude, longitude dentro dos limites do mapa.');
    }
    const nome = `Ponto informado (${latitude.toFixed(7)}, ${longitude.toFixed(7)})`;
    return { center: [longitude, latitude], text: nome, place_name: nome, pontoExplicito: true };
  }
  const direto = ponto(texto);
  if (direto) return direto;
  if (/^geo:/i.test(texto)) {
    const local = ponto(texto.slice(4).split(/[?;]/)[0]);
    if (local) return local;
    throw new Error('Coordenadas inválidas. Use latitude, longitude.');
  }
  if (!/^https?:\/\//i.test(texto)) return undefined;
  let url;
  try { url = new URL(texto); } catch { throw new Error('Link inválido. Cole o link completo do ponto no Google Maps.'); }
  if (url.hostname === 'maps.app.goo.gl' || (url.hostname === 'goo.gl' && url.pathname.startsWith('/maps'))) {
    throw new Error('Abra o link curto no Google Maps e copie o endereço completo da barra do navegador, ou copie as coordenadas do ponto.');
  }
  if (!/^(?:(?:www|maps)\.)?google\.(?:com|com\.br)$/.test(url.hostname) ||
      (url.hostname !== 'maps.google.com' && !/^\/maps(?:\/|$)/.test(url.pathname))) {
    throw new Error('Use um link de ponto do Google Maps ou coordenadas no formato latitude, longitude.');
  }
  if (/\/dir(?:\/|$)/.test(url.pathname)) throw new Error('Este link é de uma rota. Copie o link de um único ponto ou suas coordenadas.');
  let caminho;
  try { caminho = decodeURIComponent(url.pathname + url.search + url.hash); }
  catch { throw new Error('Link inválido. Copie novamente o endereço completo do Google Maps.'); }
  const pins = [...caminho.matchAll(new RegExp('!3d(' + numero + ')!4d(' + numero + ')', 'g'))];
  if (pins.length === 1) return ponto(pins[0][1] + ',' + pins[0][2]);
  if (pins.length > 1) throw new Error('Este link contém vários pontos. Copie as coordenadas de um único ponto.');
  for (const chave of ['query', 'q']) {
    const local = ponto(url.searchParams.get(chave) || '');
    if (local) return local;
  }
  const lugar = caminho.match(/\/maps\/(?:place|search)\/([^/]+)/);
  const local = lugar && ponto(lugar[1]);
  if (local) return local;
  throw new Error('O link não contém as coordenadas do ponto. No Google Maps, clique com o botão direito no local e copie latitude, longitude.');
}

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
