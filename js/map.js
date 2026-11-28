// Cria um mapa dentro da div informada.
// Assim, a mesma configuração pode ser reutilizada em vários mapas.
function criarMapa(container, center, zoom = 15) {
  const mapa = new maplibregl.Map({
    container,
    // Troque esta URL para usar outro estilo de mapa.
    style: 'https://api.maptiler.com/maps/streets-v2-dark/style.json?key=1210fmf60PURWzVOx1Ow',
    // Coordenadas no formato [longitude, latitude].
    center,
    // Aumente o zoom para aproximar e diminua para afastar.
    zoom,
    // Inclinação 3D e rotação horizontal da câmera.
    pitch: 60,
    bearing: -20
  });

  // Permite girar e rotacionar o mapa com o mouse ou toque.
  mapa.dragRotate.enable();
  mapa.touchZoomRotate.enableRotation();

  mapa.on('load', () => {
    const layers = mapa.getStyle().layers;

    layers.forEach((layer) => {
      if (layer.id.includes('building') && layer.type === 'fill-extrusion') {
        // Personaliza a aparência dos prédios 3D.
        mapa.setPaintProperty(layer.id, 'fill-extrusion-color', '#1a1e23');
        mapa.setPaintProperty(layer.id, 'fill-extrusion-opacity', 0.95);
        mapa.setPaintProperty(layer.id, 'fill-extrusion-height', ['get', 'render_height']);
      }
    });
  });

  return mapa;
}

// Cada mapa usa uma div com um id único.
const map = criarMapa('map', [-46.7093, -23.6270], 15);

const botao2D = document.getElementById('mapa-modo-2d');
const botao3D = document.getElementById('mapa-modo-3d');

if (botao2D && botao3D) {
  let relevoAtivo = true; // O mapa começa em 3D, com prédios em volume.

  function atualizarRelevo() {
    const camadas = map.getStyle()?.layers ?? [];
    for (const camada of camadas) {
      if (camada.type === 'fill-extrusion') {
        // Esconde só as camadas com volume. Ruas, nomes e marcadores continuam visíveis.
        map.setLayoutProperty(camada.id, 'visibility', relevoAtivo ? 'visible' : 'none');
      }
    }
  }

  function selecionarModo(comRelevo) {
    const mesmoModo = relevoAtivo === comRelevo;
    // Ao trocar de modo, 2D abre de cima e 3D abre inclinado.
    // Ao clicar no modo ativo, alterna entre 0° e 60°.
    const inclinar = mesmoModo ? map.getPitch() === 0 : comRelevo;

    relevoAtivo = comRelevo;
    botao2D.setAttribute('aria-pressed', String(!relevoAtivo));
    botao3D.setAttribute('aria-pressed', String(relevoAtivo));
    atualizarRelevo();
    map.easeTo({ pitch: inclinar ? 60 : 0 });
  }

  map.on('load', atualizarRelevo); // Aplica o modo escolhido quando o estilo carregar.
  botao2D.addEventListener('click', () => selecionarModo(false));
  botao3D.addEventListener('click', () => selecionarModo(true));
}

function girarMapa(graus) {
  const anguloAtual = map.getBearing(); // Lê a rotação atual.
  map.easeTo({
    bearing: anguloAtual + graus, // Gira a câmera sem alterar a inclinação.
    duration: 250,
  });
}

document.getElementById('mapa-girar-esquerda')?.addEventListener('click', () => girarMapa(-30));
document.getElementById('mapa-girar-direita')?.addEventListener('click', () => girarMapa(30));

// Busca de lugares exclusiva do map2.
const searchForm = document.querySelector('#map2-search-form');
const searchInput = document.querySelector('#map2-search-input');
const searchStatus = document.querySelector('#map2-search-status');
let searchMarker;

searchForm?.addEventListener('submit', async (event) => {
  event.preventDefault();

  const query = searchInput.value.trim();
  if (!query) {
    searchStatus.textContent = 'Digite um lugar para procurar.';
    return;
  }

  searchStatus.textContent = 'Procurando...';

  try {
    const encodedQuery = encodeURIComponent(query);
    const response = await fetch(
      `https://api.maptiler.com/geocoding/${encodedQuery}.json?key=1210fmf60PURWzVOx1Ow&language=pt`
    );

    if (!response.ok) {
      throw new Error(`Busca falhou com status ${response.status}.`);
    }

    const data = await response.json();
    const result = data.features?.[0];

    if (!result || !result.center) {
      searchStatus.textContent = 'Nenhum lugar encontrado.';
      return;
    }

    if (searchMarker) {
      searchMarker.remove();
    }

    searchMarker = new maplibregl.Marker()
      .setLngLat(result.center)
      .setPopup(new maplibregl.Popup().setText(result.place_name || result.text || query))
      .addTo(map2);

    map2.flyTo({
      center: result.center,
      zoom: 16,
      essential: true
    });

    searchStatus.textContent = result.place_name || 'Lugar encontrado.';
  } catch (error) {
    console.error('Erro ao procurar lugar:', error);
    searchStatus.textContent = 'Não foi possível realizar a busca.';
  }
});

// A localização do usuário será aplicada ao primeiro mapa.
if (
  navigator.geolocation && // Verifica se o navegador oferece geolocalização.
  window.confirm('Você permite que o Conexão Segura use sua localização para mostrar onde você está no mapa?')
) {
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lon = position.coords.longitude;
      const lat = position.coords.latitude;

      console.log('Sua localização:', lon, lat);

      map2.flyTo({
        center: [lon, lat],
        zoom: 16,
        pitch: 60,
        essential: true,
        duration: 3000
      });

    },
    (error) => {
      console.error('Erro ao obter localização:', error);
      alert('Não foi possível obter sua localização. Verifique as permissões do navegador.');
    }
  );
} else if (!navigator.geolocation) {
  alert('Seu navegador não suporta geolocalização.');
}

// Exemplo para adicionar um marcador no segundo mapa:
// new maplibregl.Marker()
//   .setLngLat([-46.6333, -23.5505])
//   .addTo(map2);