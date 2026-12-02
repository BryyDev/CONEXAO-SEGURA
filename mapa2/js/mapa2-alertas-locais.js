// Alertas comunitários ficam no localStorage deste navegador; não são enviados a um servidor
// nem devem ser interpretados como avisos oficiais ou verificados pela equipe do site.
function configurarAlertasLocais(mapa, avisar) {
  const chave = 'conexao-segura:alertas-mapa:v1';
  const dialogo = document.getElementById('mapa2-alerta-dialogo');
  const formulario = document.getElementById('mapa2-alerta-form');
  const status = document.getElementById('mapa2-alerta-status');
  const marcadores = new Map();
  const camadasVisiveis = { alertas: true, transito: true };
  const tiposValidos = new Set(['alertas', 'transito', 'apoio']);
  const icones = {
    alertas: '../assets/mapTrue/bell.svg',
    transito: '../assets/noticias-mapa/Bus.png',
    apoio: '../assets/configuracoes_de_usuario/icones/svg/escudo.svg',
  };
  const nomes = {
    alertas: 'Alerta comunitário',
    transito: 'Trânsito / ônibus',
    apoio: 'Apoio / serviço',
  };
  let alertas;
  let selecionando = false;
  let rascunho;

  function valido(alerta) {
    return alerta && typeof alerta.id === 'string' && alerta.id.length > 0 &&
      tiposValidos.has(alerta.tipo) && typeof alerta.titulo === 'string' &&
      alerta.titulo.trim().length > 0 && alerta.titulo.length <= 90 &&
      typeof alerta.detalhes === 'string' && alerta.detalhes.length <= 500 &&
      Array.isArray(alerta.coordenadas) && alerta.coordenadas.length === 2 &&
      Number.isFinite(alerta.coordenadas[0]) && Number.isFinite(alerta.coordenadas[1]) &&
      Math.abs(alerta.coordenadas[0]) <= 180 && Math.abs(alerta.coordenadas[1]) <= 85 &&
      typeof alerta.criadoEm === 'string';
  }

  function lerAlertas() {
    // Valida tudo que veio do armazenamento antes de criar elementos no mapa.
    const texto = localStorage.getItem(chave);
    if (!texto) return [];
    const dados = JSON.parse(texto);
    if (!Array.isArray(dados) || !dados.every(valido)) {
      throw new Error('Os alertas salvos têm formato inválido.');
    }
    return dados;
  }

  function criarMarcador(alerta) {
    const elemento = document.createElement('button');
    elemento.type = 'button';
    elemento.className = 'mapa2-pin';
    elemento.dataset.tipo = alerta.tipo;
    elemento.setAttribute('aria-label', `${nomes[alerta.tipo]}: ${alerta.titulo}`);

    const icone = document.createElement('img');
    icone.src = new URL(icones[alerta.tipo], urlConversaDoMapa).href; // Resolve o ícone a partir da página principal, inclusive na entrada alternativa.
    icone.alt = '';
    elemento.append(icone);

    const conteudo = document.createElement('article');
    conteudo.className = 'mapa2-alerta-popup';
    const categoria = document.createElement('small');
    categoria.textContent = `${nomes[alerta.tipo]} · relato local`;
    const titulo = document.createElement('strong');
    titulo.textContent = alerta.titulo;
    const detalhes = document.createElement('p');
    detalhes.textContent = alerta.detalhes;
    const data = document.createElement('small');
    data.textContent = new Date(alerta.criadoEm).toLocaleString('pt-BR');
    conteudo.append(categoria, titulo, detalhes, data);

    const marcador = new maplibregl.Marker({ element: elemento, anchor: 'bottom' }) // Alinha a ponta à coordenada do alerta.
      .setLngLat(alerta.coordenadas)
      .setPopup(new maplibregl.Popup({ maxWidth: '280px' }).setDOMContent(conteudo))
      .addTo(mapa);
    const camada = alerta.tipo === 'transito' ? 'transito' : 'alertas';
    elemento.hidden = !camadasVisiveis[camada];
    marcadores.set(alerta.id, marcador);
    return marcador;
  }

  try {
    alertas = lerAlertas();
    alertas.forEach(criarMarcador);
  } catch (erro) {
    alertas = [];
    status.textContent = 'Não foi possível carregar os relatos locais salvos.';
    console.error('Erro ao carregar alertas do mapa:', erro);
  }

  function cancelarSelecao() {
    if (!selecionando) return false;
    selecionando = false;
    rascunho = undefined;
    mapa.getCanvas().style.cursor = '';
    return true;
  }

  function iniciarCriacao() {
    // Primeiro coleta o relato no diálogo; depois o usuário escolhe o ponto no mapa.
    formulario.reset();
    status.textContent = '';
    dialogo.showModal();
  }

  document.getElementById('mapa2-alerta-cancelar').addEventListener('click', () => dialogo.close());
  formulario.addEventListener('submit', evento => {
    evento.preventDefault();
    const titulo = formulario.elements.titulo.value.trim();
    const detalhes = formulario.elements.detalhes.value.trim();
    const tipo = formulario.elements.tipo.value;
    if (!titulo || !detalhes || !tiposValidos.has(tipo)) {
      status.textContent = 'Preencha o título, os detalhes e uma categoria válida.';
      return;
    }

    rascunho = { titulo, detalhes, tipo };
    selecionando = true;
    dialogo.close();
    mapa.getCanvas().style.cursor = 'crosshair';
    avisar('Toque no mapa para posicionar o relato. Pressione Esc para cancelar.');
  });

  return {
    iniciarCriacao,
    cancelarSelecao,
    selecionar(lngLat) {
      if (!selecionando || !rascunho) return false;
      const coordenadas = lngLat.toArray();
      const alerta = {
        ...rascunho,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        coordenadas,
        criadoEm: new Date().toISOString(),
      };

      try {
        if (alertas.length >= 100) throw new Error('Limite de 100 relatos locais atingido.');
        const salvos = lerAlertas();
        localStorage.setItem(chave, JSON.stringify([...salvos, alerta]));
      } catch (erro) {
        console.error('Erro ao salvar alerta local:', erro);
        avisar(erro.message === 'Limite de 100 relatos locais atingido.'
          ? erro.message
          : 'Não foi possível salvar o relato neste navegador.');
        cancelarSelecao();
        return true;
      }

      alertas.push(alerta);
      const marcador = criarMarcador(alerta);
      selecionando = false;
      rascunho = undefined;
      mapa.getCanvas().style.cursor = '';
      mapa.flyTo({ center: coordenadas, zoom: 16 });
      marcador.togglePopup();
      document.dispatchEvent(new Event('mapa:alerta-adicionado'));
      avisar('Relato local adicionado. Ele só fica visível neste navegador.');
      return true;
    },
    listar() {
      return alertas.map(alerta => ({ ...alerta }));
    },
    abrir(id) {
      const alerta = alertas.find(item => item.id === id);
      const marcador = marcadores.get(id);
      if (!alerta || !marcador) return false;
      mapa.flyTo({ center: alerta.coordenadas, zoom: 16 });
      if (!marcador.getPopup().isOpen()) marcador.togglePopup();
      return true;
    },
    definirCamada(tipo, visivel) {
      camadasVisiveis[tipo] = visivel;
      for (const alerta of alertas) {
        const camada = alerta.tipo === 'transito' ? 'transito' : 'alertas';
        if (camada === tipo) {
          const marcador = marcadores.get(alerta.id);
          marcador?.getElement().toggleAttribute('hidden', !visivel);
          if (!visivel && marcador?.getPopup().isOpen()) marcador.togglePopup();
        }
      }
    },
  };
}
