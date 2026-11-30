// Gerencia relatos criados pelo usuário. Texto, coordenadas e imagem ficam somente
// no localStorage deste navegador; isso não publica a notícia para outros usuários.
function configurarNoticiasLocais(mapa, avisar) {
  const chave = 'conexao-segura:noticias-mapa:v1';
  const dialogo = document.getElementById('mapa2-noticia-dialogo');
  const formulario = dialogo.querySelector('form');
  const status = formulario.querySelector('.mapa2-noticia-status');
  const salvar = formulario.querySelector('button[type="submit"]');
  const cancelar = formulario.querySelector('[data-cancelar-noticia]');
  const noticias = [];
  let selecionando = false;
  let camadaVisivel = true;
  let coordenadas;

  function carregar() {
    const armazenadas = JSON.parse(localStorage.getItem(chave) || '[]');
    if (!Array.isArray(armazenadas)) throw new Error('Armazenamento incompatível.');
    return armazenadas;
  }

  function adicionarMarcador(noticia) {
    if (!noticia || !Array.isArray(noticia.coordenadas) || noticia.coordenadas.length !== 2 ||
      !noticia.coordenadas.every(Number.isFinite) || typeof noticia.texto !== 'string' ||
      typeof noticia.foto !== 'string' || !/^data:image\/(webp|jpeg|png);base64,/.test(noticia.foto)) return;

    const marcador = document.createElement('button');
    marcador.type = 'button';
    marcador.className = 'mapa2-pin';
    marcador.dataset.tipo = 'noticia';
    marcador.hidden = !camadaVisivel;
    marcador.setAttribute('aria-label', 'Abrir notícia salva');
    const icone = document.createElement('img');
    icone.src = '../assets/configuracoes_de_usuario/icones/svg/documento.svg';
    icone.alt = '';
    marcador.append(icone);

    const conteudo = document.createElement('article');
    conteudo.className = 'mapa2-noticia-popup';
    const titulo = document.createElement('strong');
    titulo.textContent = 'Notícia salva neste navegador';
    const foto = document.createElement('img');
    foto.src = noticia.foto;
    foto.alt = 'Foto anexada à notícia';
    const texto = document.createElement('p');
    texto.textContent = noticia.texto;
    conteudo.append(titulo, foto, texto);

    const marcadorMapa = new maplibregl.Marker({ element: marcador }).setLngLat(noticia.coordenadas)
      .setPopup(new maplibregl.Popup({ maxWidth: '265px' }).setDOMContent(conteudo))
      .addTo(mapa);
    noticias.push({ noticia, marcador: marcadorMapa });
    return marcadorMapa;
  }

  async function compactarFoto(arquivo) {
    // Redimensiona antes de salvar: reduz o uso do localStorage, que tem limite pequeno.
    if (!arquivo?.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.');
    const url = URL.createObjectURL(arquivo);
    try {
      const imagem = new Image();
      imagem.src = url;
      await imagem.decode();
      const escala = Math.min(1, 720 / Math.max(imagem.naturalWidth, imagem.naturalHeight));
      const tela = document.createElement('canvas');
      tela.width = Math.max(1, Math.round(imagem.naturalWidth * escala));
      tela.height = Math.max(1, Math.round(imagem.naturalHeight * escala));
      tela.getContext('2d').drawImage(imagem, 0, 0, tela.width, tela.height);
      return tela.toDataURL('image/webp', 0.8);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  try {
    carregar().forEach(adicionarMarcador);
  } catch {
    // Um problema no armazenamento das notícias não impede o uso do mapa.
  }

  function cancelarSelecao() {
    if (!selecionando) return false;
    selecionando = false;
    mapa.getCanvas().style.cursor = '';
    return true;
  }

  function escolherPonto() {
    // O formulário só abre depois de a posição da notícia ser marcada no mapa.
    selecionando = true;
    mapa.getCanvas().style.cursor = 'crosshair';
    avisar('Toque no mapa para marcar a notícia. Pressione Esc para cancelar.');
  }

  function selecionar(lngLat) {
    if (!cancelarSelecao()) return false;
    coordenadas = lngLat.toArray();
    formulario.reset();
    status.textContent = '';
    dialogo.showModal();
    return true;
  }

  cancelar.addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('cancel', evento => {
    if (salvar.disabled) evento.preventDefault();
  });
  formulario.addEventListener('submit', async evento => {
    evento.preventDefault();
    const texto = formulario.elements.texto.value.trim();
    if (!texto || texto.length > 800 || !coordenadas) {
      status.textContent = 'Escreva um texto de até 800 caracteres.';
      return;
    }
    salvar.disabled = cancelar.disabled = true;
    status.textContent = '';
    try {
      let foto;
      try {
        foto = await compactarFoto(formulario.elements.foto.files[0]);
      } catch {
        status.textContent = 'Não foi possível abrir a foto. Escolha outra imagem.';
        return;
      }
      const noticia = { coordenadas, texto, foto };
      try {
        const atuais = carregar();
        localStorage.setItem(chave, JSON.stringify([...atuais, noticia]));
      } catch {
        status.textContent = 'Não foi possível salvar neste navegador. O armazenamento pode estar cheio ou bloqueado.';
        return;
      }
      adicionarMarcador(noticia)?.togglePopup();
      dialogo.close();
      avisar('Notícia salva no ponto escolhido.');
      document.dispatchEvent(new Event('mapa:noticia-adicionada'));
    } finally {
      salvar.disabled = cancelar.disabled = false;
    }
  });
  return {
    escolherPonto,
    selecionar,
    cancelarSelecao,
    listar: () => noticias.map(({ noticia }) => ({ ...noticia })),
    abrir(indice) {
      const entrada = noticias[indice];
      if (!entrada) return false;
      mapa.flyTo({ center: entrada.noticia.coordenadas, zoom: 16 });
      if (!entrada.marcador.getPopup().isOpen()) entrada.marcador.togglePopup();
      return true;
    },
    definirCamada(visivel) {
      camadaVisivel = Boolean(visivel);
      for (const { marcador } of noticias) {
        marcador.getElement().hidden = !camadaVisivel;
        if (!camadaVisivel && marcador.getPopup().isOpen()) marcador.togglePopup();
      }
    },
  };
}
