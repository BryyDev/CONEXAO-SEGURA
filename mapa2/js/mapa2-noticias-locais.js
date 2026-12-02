// Publica relatos no Supabase e preserva os marcadores antigos deste navegador.
const urlConversaDoMapa = new URL('../../pages/noticias.html', document.currentScript.src); // Resolve Notícias nas duas entradas do mapa.
function configurarNoticiasLocais(mapa, avisar, mostrarCamada) {
  const chave = 'conexao-segura:noticias-mapa:v1';
  const dialogo = document.getElementById('mapa2-noticia-dialogo');
  const formulario = dialogo.querySelector('form');
  const status = formulario.querySelector('.mapa2-noticia-status');
  const salvar = formulario.querySelector('button[type="submit"]');
  const cancelar = formulario.querySelector('[data-cancelar-noticia]');
  const noticias = []; // Mantém os marcadores apresentados neste mapa.
  const cliente = window.clienteCabecalho; // Reusa a sessão do site.
  const colunas = 'id,autor,texto,foto,latitude,longitude'; // Lê apenas dados exibidos no mapa.
  let alvo = new URLSearchParams(location.search).get('publicacao'); // Guarda o ponto escolhido em Notícias.
  let carregando = false; // Evita consultas sobrepostas.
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
      !noticia.coordenadas.every(Number.isFinite) || typeof noticia.texto !== 'string') return; // A presença de uma foto não determina se existe um ponto.

    const marcador = document.createElement('button');
    marcador.type = 'button';
    marcador.className = 'mapa2-pin';
    marcador.dataset.tipo = 'noticia';
    marcador.hidden = !camadaVisivel;
    marcador.setAttribute('aria-label', 'Abrir notícia no mapa'); // Identifica o marcador no teclado.
    const icone = document.createElement('img');
    icone.src = new URL('../assets/configuracoes_de_usuario/icones/svg/documento.svg', urlConversaDoMapa).href; // Resolve o ícone também na entrada alternativa.
    icone.alt = '';
    marcador.append(icone);

    const conteudo = document.createElement('article');
    conteudo.className = 'mapa2-noticia-popup';
    const titulo = document.createElement('strong');
    titulo.textContent = noticia.autor || 'Notícia salva neste navegador'; // Mostra o autor quando o relato é compartilhado.
    const texto = document.createElement('p');
    texto.textContent = noticia.texto;
    conteudo.append(titulo); // Exibe a identificação do relato.
    if (/^data:image\/(webp|jpeg|png);base64,/.test(noticia.foto || '')) { // Exibe a imagem quando ela estiver disponível.
      const foto = document.createElement('img'); // Cria a mídia do relato.
      foto.src = noticia.foto; // Usa o formato validado acima.
      foto.alt = 'Foto anexada à notícia'; // Descreve a mídia para leitores de tela.
      conteudo.append(foto); // Acrescenta a imagem ao popup.
    }
    conteudo.append(texto); // Exibe a publicação.
    if (noticia.id) { // Liga o marcador à mesma conversa do feed.
      const link = document.createElement('a'); // Cria a navegação para Notícias.
      link.href = new URL('?publicacao=' + encodeURIComponent(noticia.id), urlConversaDoMapa).href; // Usa a publicação compartilhada.
      link.textContent = 'Ver comentários em Notícias'; // Informa para onde leva.
      conteudo.append(link); // Exibe a ação no marcador.
    } // Encerra o atalho.

    const marcadorMapa = new maplibregl.Marker({ element: marcador, anchor: 'bottom' }) /* Alinha a ponta do pin à coordenada. */.setLngLat(noticia.coordenadas)
      .setPopup(new maplibregl.Popup({ maxWidth: '265px' }).setDOMContent(conteudo))
      .addTo(mapa);
    noticias.push({ noticia, marcador: marcadorMapa });
    return marcadorMapa;
  }

  async function compactarFoto(arquivo) {
    // Redimensiona a foto para respeitar o limite do banco.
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
      const foto = tela.toDataURL('image/jpeg', .72); // Gera uma imagem leve compatível com o feed.
      if (foto.length > 350000) throw new Error('A foto ficou muito grande. Escolha outra imagem.'); // Aplica o mesmo limite do banco.
      return foto; // Retorna o conteúdo pronto para publicar.
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  try {
    carregar().forEach(adicionarMarcador);
  } catch {
    // Um problema no armazenamento das notícias não impede o uso do mapa.
  }

  async function carregarCompartilhadas() { // Busca os pontos públicos para as contas autenticadas.
    if (!cliente || carregando) return; // Evita rodar sem cliente ou repetir uma consulta ativa.
    carregando = true; // Marca a consulta ativa.
    try { // Libera a consulta mesmo se a rede falhar.
      const { data: sessao } = await cliente.auth.getSession(); // Lê a sessão utilizada no site.
      if (!sessao?.session) return; // O banco protege o feed com autenticação.
      const { data } = await cliente.from('comunidade_publicacoes').select(colunas).not('latitude', 'is', null).order('criado_em', { ascending: false }).limit(40); // Busca os pontos mais recentes.
      const itens = data || []; // Mantém os marcadores já carregados se a consulta falhar.
      if (alvo && /^[a-f0-9-]{36}$/i.test(alvo) && !itens.some(item => item.id === alvo)) { // Busca um marcador antigo aberto por link.
        const { data: ponto } = await cliente.from('comunidade_publicacoes').select(colunas).eq('id', alvo).not('latitude', 'is', null).maybeSingle(); // Busca só o ID indicado.
        if (ponto) itens.push(ponto); // Acrescenta o resultado à lista visível.
      } // Encerra a busca por ID.
      for (const item of itens) { // Mantém um marcador por publicação.
        if (!noticias.some(entrada => entrada.noticia.id === item.id)) adicionarMarcador({ ...item, coordenadas: [item.longitude, item.latitude] }); // Usa a ordem longitude e latitude do mapa.
      } // Encerra a montagem dos marcadores.
      const entrada = alvo && noticias.find(registro => registro.noticia.id === alvo); // Localiza o ponto aberto pelo feed.
      if (entrada) { // Centraliza o ponto somente uma vez.
        alvo = null; // Preserva a navegação manual nas próximas atualizações.
        destacar(entrada); // Exibe o marcador mesmo se a camada estiver desligada.
      } // Encerra a abertura do ponto.
      document.dispatchEvent(new Event('mapa:noticia-adicionada')); // Atualiza a lista lateral do mapa.
    } finally { carregando = false; } // Permite atualizar novamente.
  } // Encerra a leitura compartilhada.

  void carregarCompartilhadas().catch(() => {}); // Carrega os pontos ao abrir a página.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void carregarCompartilhadas().catch(() => {}); }); // Atualiza ao voltar para a aba.

  function destacar({ noticia, marcador }) { // Abre a publicação sobre seu ponto.
    mostrarCamada(); // Liga a camada e sincroniza a opção no painel.
    mapa.flyTo({ center: noticia.coordenadas, zoom: Math.max(16, mapa.getZoom()) }); // Usa o ponto escolhido sem afastar quem já está perto.
    if (!marcador.getPopup().isOpen()) marcador.togglePopup(); // Abre os dados da notícia.
  } // Encerra a abertura do marcador.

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
    coordenadas = lngLat.wrap().toArray(); // Normaliza a longitude para o intervalo aceito pelo banco.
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
    if (salvar.disabled) return; // Protege contra envios duplicados.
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
      } catch (erro) {
        status.textContent = erro.message.startsWith('A foto') ? erro.message : 'Não foi possível abrir a foto. Escolha outra imagem.'; // Explica por que a foto falhou.
        return;
      }
      const { data: sessao } = cliente ? await cliente.auth.getSession() : {}; // Confere se a publicação tem uma sessão ativa.
      if (!sessao?.session) { status.textContent = 'Entre na sua conta para publicar esta notícia.'; return; } // Mantém o formulário preenchido.
      const [longitude, latitude] = coordenadas; // Separa as coordenadas do ponto.
      const { data, error } = await cliente.from('comunidade_publicacoes').insert({ texto, foto, latitude, longitude }).select(colunas).single(); // Publica no mesmo feed de Notícias.
      if (error) throw error; // Mantém o formulário em caso de falha.
      const marcador = noticias.find(entrada => entrada.noticia.id === data.id)?.marcador // Reaproveita o marcador se uma leitura já o trouxe.
        || adicionarMarcador({ ...data, coordenadas }); // Cria o marcador só depois de o banco salvar.
      dialogo.close(); // Fecha o formulário antes de abrir o popup.
      if (marcador) destacar({ noticia: { coordenadas }, marcador }); // Centraliza e mantém o ponto visível.
      avisar('Notícia publicada no Mapa e em Notícias.'); // Confirma o envio compartilhado.
      document.dispatchEvent(new Event('mapa:noticia-adicionada'));
    } catch { status.textContent = 'Não foi possível publicar. Tente novamente.'; } // Preserva os dados para outra tentativa.
    finally {
      salvar.disabled = cancelar.disabled = false;
    }
  });
  return {
    async buscarProximas(coords, raio, distancia) { // Procura posts de todas as contas dentro do raio.
      const { data: sessao } = cliente ? await cliente.auth.getSession() : {}; // Lê a sessão já existente.
      if (!sessao?.session) return null; // Indica que o feed exige login.
      const margemLat = raio / 110574; // Converte o raio em uma margem conservadora de latitude.
      const cos = Math.cos(Math.min(89.99, Math.abs(coords.latitude) + margemLat) * Math.PI / 180); // Ajusta a largura do retângulo à latitude.
      const margemLng = Math.min(180, raio / (111000 * cos)); // Converte o raio em graus de longitude.
      const oeste = coords.longitude - margemLng; // Borda oeste da busca preliminar.
      const leste = coords.longitude + margemLng; // Borda leste da busca preliminar.
      const origem = [coords.longitude, coords.latitude]; // Usa a ordem do MapLibre.
      const candidatos = []; // Guarda metadados sem baixar todas as fotos.
      let cursor; // Pagina sem perder registros quando entram novas notícias.
      while (true) { // Consulta todas as páginas do retângulo.
        let consulta = cliente.from('comunidade_publicacoes').select('id,autor,texto,latitude,longitude') // Lê apenas publicações com ponto.
          .gte('latitude', coords.latitude - margemLat).lte('latitude', coords.latitude + margemLat).order('id').limit(250); // Limita cada resposta.
        if (cursor) consulta = consulta.gt('id', cursor); // Continua depois do ID anterior.
        if (margemLng < 180) { // Filtra longitude quando o retângulo não cobre toda a faixa.
          consulta = oeste < -180 ? consulta.or('longitude.gte.' + (oeste + 360) + ',longitude.lte.' + leste)
            : leste > 180 ? consulta.or('longitude.gte.' + oeste + ',longitude.lte.' + (leste - 360))
            : consulta.gte('longitude', oeste).lte('longitude', leste); // Trata a passagem pelo meridiano de 180°.
        }
        const { data, error } = await consulta; // Busca uma página de candidatos.
        if (error) throw error; // Distingue falha de uma lista realmente vazia.
        for (const item of data) { // Confere o raio circular com a distância real.
          const coordenadas = [item.longitude, item.latitude]; // Monta o ponto do relato.
          const metros = distancia(origem, coordenadas); // Calcula a distância em metros.
          if (metros <= raio) candidatos.push({ ...item, coordenadas, metros }); // Guarda apenas os pontos dentro do círculo.
        }
        if (data.length < 250) break; // Encerra ao chegar à última página.
        cursor = data.at(-1).id; // Guarda a posição da próxima página.
      }
      const proximas = candidatos.sort((a, b) => a.metros - b.metros).slice(0, 4); // Seleciona as quatro mais próximas.
      if (!proximas.length) return proximas; // Evita consultar fotos em uma lista vazia.
      const { data: imagens } = await cliente.from('comunidade_publicacoes').select('id,foto').in('id', proximas.map(item => item.id)); // Baixa apenas as fotos exibidas.
      const fotos = new Map((imagens || []).map(item => [item.id, item.foto])); // Associa cada foto ao seu post.
      return proximas.map(item => ({ ...item, foto: fotos.get(item.id) })); // Devolve os cards na ordem de proximidade.
    },
    abrirProxima(noticia) { // Abre o ponto mesmo se ele estiver fora da lista de marcadores recentes.
      const marcador = noticias.find(item => item.noticia.id === noticia.id)?.marcador || adicionarMarcador(noticia); // Reusa o marcador quando já existe.
      if (marcador) destacar({ noticia, marcador }); // Mostra o ponto e a publicação.
    },
    escolherPonto,
    selecionar,
    cancelarSelecao,
    listar: () => noticias.map(({ noticia }) => ({ ...noticia })),
    abrir(indice) {
      const entrada = noticias[indice];
      if (!entrada) return false;
      destacar(entrada); // Abre a publicação escolhida na lista.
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
