/* Retorno do mapa para o restante do site. */
document.getElementById('mapa2-voltar')?.addEventListener('click', evento => { // Escuta o atalho após Contato.
  if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return; // Preserva os atalhos de navegação.
  if (!document.referrer || !(window.navigation?.canGoBack ?? window.history.length > 1)) return; // Usa o Início quando não há página anterior.
  const anterior = new URL(document.referrer); // Lê de onde a pessoa veio.
  const raizSite = new URL('.', evento.currentTarget.href); // Encontra a pasta raiz do site.
  if (anterior.origin !== raizSite.origin || !anterior.pathname.startsWith(raizSite.pathname)) return; // Mantém o retorno dentro do site.
  if (anterior.pathname === window.location.pathname || /\/mapa2\.html$/.test(anterior.pathname)) return; // Evita voltar para outra entrada do mesmo mapa.
  evento.preventDefault(); // Troca o destino padrão pelo histórico do navegador.
  window.history.back(); // Volta para a página anterior do site.
}); // Encerra a configuração do atalho.

(async () => {
  // A sessão identifica somente o espaço local; autorização continua no Supabase.
  let idLocal;
  try { idLocal = (await window.clienteCabecalho?.auth.getSession())?.data?.session?.user?.id; } catch {}
  const localStorage = window.criarArmazenamentoPrivado(idLocal);
  // Controlador da página: conecta os controles do HTML aos módulos do mapa.
  // Os módulos de mapa, camadas e dados devem carregar antes deste arquivo.
  // A visão ampla inicia a aproximação até a posição autorizada; MapLibre usa [longitude, latitude].
  const centro = [-46.6365, -23.5364];
  const area = document.querySelector('.mapa2-area');
  const status = document.getElementById('mapa2-app-status');
  const busca = document.getElementById('mapa2-app-busca');
  const rota = document.getElementById('mapa2-rota');
  const avaliacaoRota = document.getElementById('mapa2-avaliacao-rota');
  const transportes = rota.querySelector('.mapa2-transportes');
  const filtrosTransporte = document.getElementById('mapa2-transporte-filtros');
  const painelTransporte = document.getElementById('mapa2-transporte-painel');
  const estadoTransporte = document.getElementById('mapa2-transporte-status');
  const listaParadasTransporte = document.getElementById('mapa2-transporte-paradas');
  const painelHorariosTransporte = document.getElementById('mapa2-transporte-horarios');
  const tituloHorariosTransporte = document.getElementById('mapa2-transporte-horarios-titulo');
  const estadoHorariosTransporte = document.getElementById('mapa2-transporte-horarios-status');
  const listaHorariosTransporte = document.getElementById('mapa2-transporte-horarios-lista');
  const botaoAtualizarTransporte = document.getElementById('mapa2-transporte-atualizar');
  const botaoFecharTransporte = document.getElementById('mapa2-transporte-fechar');
  const itinerariosPainel = document.getElementById('mapa2-itinerarios');
  const listaItinerarios = document.getElementById('mapa2-itinerario-lista');
  const campoPartida = rota.elements.partida;
  const campoDestino = rota.elements.destino;
  const iniciarRota = document.getElementById('mapa2-iniciar-rota');
  const painelHabitual = document.getElementById('mapa2-rota-habitual');
  const campoEmail = document.getElementById('mapa2-email-emergencia');
  const campoEmailUsuario = document.getElementById('mapa2-email-usuario');
  const dialogoContato = document.getElementById('mapa2-contato-dialogo');
  const estadoContato = document.getElementById('mapa2-contato-status');
  const salvarHabitual = document.getElementById('mapa2-salvar-habitual');
  const carregarHabitual = document.getElementById('mapa2-carregar-habitual');
  const simularHabitual = document.getElementById('mapa2-simular-habitual');
  const controlesSimulacao = document.getElementById('mapa2-controles-simulacao');
  const velocidadeSimulacao = document.getElementById('mapa2-velocidade-simulacao');
  const estadoHabitual = document.getElementById('mapa2-habitual-status');
  const avisoDesvio = document.getElementById('mapa2-aviso-desvio');
  const mensagemDesvio = document.getElementById('mapa2-desvio-mensagem');
  const estadoEnvio = document.getElementById('mapa2-desvio-envio');
  const chaveHabitual = 'conexao-segura:rota-habitual:v1';
  let rotaHabitual;
  const chaveEmail = 'conexao-segura:email-emergencia:v1';
  let emailEmergencia = '';
  const chaveEmailUsuario = 'conexao-segura:email-usuario:v1';
  let emailUsuario = '';
  let usandoHabitual = false;
  let simulacao;
  let posicionouCamera = false;
  let seguirDirecao = true;
  let envioDesvio;
  let desdeDesvio;
  let ultimaAmostraDesvio;
  let desvioConfirmado = false;

  try {
    emailEmergencia = localStorage.getItem(chaveEmail) || '';
    emailUsuario = localStorage.getItem(chaveEmailUsuario) || '';
    rotaHabitual = JSON.parse(localStorage.getItem(chaveHabitual) || 'null');
    if (!Array.isArray(rotaHabitual) || rotaHabitual.length < 2 ||
      !rotaHabitual.every(ponto => Array.isArray(ponto) && ponto.length === 2 && ponto.every(Number.isFinite))) {
      rotaHabitual = undefined;
    }
  } catch {
    estadoHabitual.textContent = 'O armazenamento do navegador está indisponível.';
  }
  campoEmail.value = emailEmergencia;
  campoEmailUsuario.value = emailUsuario;
  const campoBusca = busca.elements.local;
  const sugestoes = new WeakMap();
  let destinoMarcado;
  let campoParaMarcar;
  let trajetoAtual;
  let acompanhamento;
  let marcadoresRota = [];
  let marcadoresTransporte = [];
  let itinerariosTransporte = [];
  let paradasTransporteCarregadasEm = 0;
  let geracaoConsultaParadas = 0;
  let geracaoConsultaHorarios = 0;
  const botaoLocalizarPartida = rota.querySelector('[data-acao="localizar-partida"]');
  let partidaLocalizada;
  let enderecosConfirmados;
  campoPartida.addEventListener('input', () => { partidaLocalizada = undefined; });
  const alertas = document.getElementById('mapa2-alertas');
  const sidebar = document.getElementById('mapa2-lateral');
  const menuToggle = document.querySelector('.mapa2-menu-toggle');
  const rotaToggle = rota.querySelector('.mapa2-rota-toggle');
  const camposRota = document.getElementById('mapa2-rota-campos');
  const dialogo = document.getElementById('mapa2-dialogo');
  const confirmarRota = document.getElementById('mapa2-confirmar-rota');
  const privacidade = document.getElementById('mapa2-privacidade');
  const abaAlertas = document.getElementById('mapa2-aba-alertas');
  const abaNoticias = document.getElementById('mapa2-aba-noticias');
  const feedAlertas = document.getElementById('mapa2-alertas-feed');
  const feedNoticias = document.getElementById('mapa2-noticias-feed');
  const feedNoticiasLocais = document.getElementById('mapa2-noticias-locais-feed');
  const noticiasApiLista = document.getElementById('mapa2-noticias-api-lista');
  const noticiasApiStatus = document.getElementById('mapa2-noticias-api-status');
  const noticiasAtualizar = document.getElementById('mapa2-noticias-atualizar');
  const estadoFeed = document.getElementById('mapa2-feed-status');
  const dialogoRegioes = document.getElementById('mapa2-regioes-dialogo');
  const regiaoAtual = document.getElementById('mapa2-regiao-atual');
  const listaRegioes = document.getElementById('mapa2-regioes-opcoes');
  const estadoRegioes = document.getElementById('mapa2-regioes-vazio');
  const estadoRegiao = document.getElementById('mapa2-regiao-status');
  const adicionarRegiao = document.getElementById('mapa2-regiao-adicionar');
  const municipioSelect = document.getElementById('mapa2-regiao-municipio');
  const municipioAdicionar = document.getElementById('mapa2-regiao-municipio-adicionar');
  const estadoCatalogoMunicipios = document.getElementById('mapa2-regiao-catalogo-status');
  const formularioRegiao = document.getElementById('mapa2-regiao-form');
  const chaveRegioes = 'conexao-segura:regioes-mapa:v1';
  const chaveCatalogoMunicipios = 'conexao-segura:municipios-sp:v1';
  const limiteRegioesSalvas = 645;
  let regioesSalvas = [];
  let municipiosSp = [];
  let requisicaoMunicipios;
  let catalogoMunicipiosPronto = false;
  let regiaoSelecionada;
  let carregandoNoticias = false;
  let noticiasCarregadasEm = 0;
  let noticiasTentadaEm = 0;
  let climaMapa;
  const distanciaMaximaVia = 35;
  const precisaoMaximaNavegacao = 35;
  const precisaoMaximaPartida = precisaoMaximaNavegacao;
  const opcoesLocalizacao = { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 };
  const perfis = { foot: 'routed-foot', bike: 'routed-bike', car: 'routed-car' };
  const modosTransportePublico = ['BUS', 'SUBWAY', 'REGIONAL_RAIL'];
  const nomesModosTransporte = { BUS: 'Ônibus', SUBWAY: 'Metrô', REGIONAL_RAIL: 'Trem / CPTM' };
  let mapa;
  let alertasLocais;
  let noticiasLocais;
  let pronto = false;
  let marcadorBusca;
  let marcadorUsuario;
  let pontoManual;
  let marcadorManual;
  let ultimoResultadoBusca;
  let cancelarBuscaLocalizacao;
  const usarPontoBusca = document.getElementById('mapa2-usar-ponto-busca');
  const voltarGps = document.getElementById('mapa2-voltar-gps');
  campoBusca.addEventListener('input', () => {
    ultimoResultadoBusca = undefined;
    usarPontoBusca.hidden = true;
  });
  let localizando = false;
  let ultimaPosicao;
  let ultimaPosicaoEm = 0;
  let entradaLocalizacaoPendente = true;
  let proximaConsultaRota = 0;
  const painelProximas = document.getElementById('mapa2-noticias-proximas'); // Usa a área que exibia os exemplos.
  const raioNoticias = 5000; // Define a região como um círculo de 5 km.
  let posicaoProximas; // Guarda a leitura mais recente do GPS.
  let centroConsulta; // Guarda o ponto usado na busca anterior.
  let ultimaConsulta = 0; // Permite atualizar notícias mesmo com a pessoa parada.
  let buscandoProximas = false; // Evita consultas simultâneas.
  let observadorProximas; // Mantém o acompanhamento enquanto o mapa está visível.
  let intervaloProximas; // Agenda a atualização do conteúdo publicado.

  function exibirProximas(itens, mensagem) { // Renderiza o resultado ou o estado vazio do painel.
    painelProximas.replaceChildren(); // Remove o resultado anterior.
    if (!itens?.length) { // Informa por que não há cards para mostrar.
      const vazio = document.createElement('p'); // Cria um aviso simples.
      vazio.className = 'mapa2-lista-vazia'; // Reusa o estilo do estado vazio.
      vazio.textContent = mensagem; // Mostra o estado atual da busca.
      painelProximas.append(vazio); // Inclui o aviso no painel.
      return; // Encerra a renderização vazia.
    }
    for (const item of itens) { // Mostra as notícias na ordem de distância.
      const botao = document.createElement('button'); // Permite abrir o ponto pelo teclado ou toque.
      botao.type = 'button'; // Evita acionar formulários.
      const foto = document.createElement('img'); // Reserva a miniatura do card.
      foto.alt = ''; // O texto do card identifica a notícia.
      foto.src = /^data:image\/(jpeg|png|webp);base64,/.test(item.foto || '') ? item.foto : new URL('../assets/index/noticia-pracas.png', urlConversaDoMapa).href; // Usa a foto ou uma miniatura do projeto.
      const texto = document.createElement('span'); // Agrupa distância e texto.
      const detalhe = document.createElement('small'); // Exibe a distância calculada.
      detalhe.textContent = item.metros < 1000 ? Math.round(item.metros) + ' m' : (item.metros / 1000).toFixed(1).replace('.', ',') + ' km'; // Formata metros ou quilômetros.
      const titulo = document.createElement('strong'); // Exibe o texto publicado.
      titulo.textContent = item.texto; // Renderiza o conteúdo como texto seguro.
      texto.append(detalhe, titulo); // Junta distância e notícia.
      botao.append(foto, texto); // Monta o card completo.
      botao.addEventListener('click', () => noticiasLocais.abrirProxima(item)); // Abre o ponto no mapa.
      painelProximas.append(botao); // Inclui o card no painel.
    }
  }

  const avisoEnergia = document.getElementById('mapa2-aviso-energia'); // Mostra o aviso municipal antes da lista.
  const listaObras = document.getElementById('mapa2-obras-proximas'); // Recebe as obras dentro do raio do GPS.
  const urlAvisos = location.hostname === 'bryydev.github.io' ?
    'https://raw.githubusercontent.com/BryyDev/CONEXAO-SEGURA/main/mapa2/avisos-oficiais.json' :
    new URL('../mapa2/avisos-oficiais.json', urlConversaDoMapa); // O site publicado lê a carga atual sem depender de novo deploy.
  const marcadoresObras = []; // Permite retirar os pontos da consulta anterior.
  let ultimaConsultaAvisos; // Guarda o ponto e a hora da última consulta.
  let consultandoAvisos = false; // Impede que duas respostas atualizem o painel ao mesmo tempo.

  async function atualizarAvisosOficiais(ponto) {
    if (consultandoAvisos) return; // Aguarda a consulta em andamento.
    if (ultimaConsultaAvisos && Date.now() - ultimaConsultaAvisos.hora < 300000 &&
        distanciaEntrePontos(ultimaConsultaAvisos.ponto, ponto) < 250) return; // Consulta novamente ao se deslocar ou após cinco minutos.
    ultimaConsultaAvisos = { ponto, hora: Date.now() }; // Mede os próximos deslocamentos a partir desta leitura.
    consultandoAvisos = true;
    const sinal = AbortSignal.timeout(10000); // Evita esperar indefinidamente por uma fonte.
    try {
      const [dados, locais] = await Promise.allSettled([
        fetch(urlAvisos, { cache: 'no-cache', signal: sinal }).then(resposta => {
          if (!resposta.ok) throw new Error('Avisos indisponíveis.');
          return resposta.json();
        }),
        buscarSugestoesNoMapa(ponto.join(','), null, { tipos: 'municipality', autocomplete: false, limite: 1, signal: sinal }),
      ]); // Os dados oficiais ainda podem carregar quando a busca de município falhar.
      const municipio = locais.value?.[0]?.text; // Usa o município do GPS, mesmo que o mapa esteja centralizado em outra cidade.
      const energia = dados.value?.energia;
      const ocorrencia = energia?.municipios.find(item => item.nome.localeCompare(municipio || '', 'pt-BR', { sensitivity: 'base' }) === 0);
      const energiaRecente = Date.now() - Date.parse(energia?.data) < 2 * 60 * 60 * 1000;
      avisoEnergia.textContent = !municipio ? 'Município da localização não identificado.' :
        !energiaRecente ? 'Boletim recente de falta de luz indisponível.' :
        !ocorrencia ? `Sem dados de falta de luz para ${municipio} neste boletim.` :
        `${municipio} · ${ocorrencia.ocorrencias} ${ocorrencia.ocorrencias === 1 ? 'ocorrência' : 'ocorrências'} de falta de luz · ${new Date(energia.data).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })}`;
      avisoEnergia.classList.toggle('mapa2-aviso-ativo', Boolean(energiaRecente && ocorrencia?.ocorrencias));
      listaObras.replaceChildren(); // Remove os resultados da localização anterior.
      marcadoresObras.splice(0).forEach(marcador => marcador.remove());
      const obras = dados.value?.obras;
      if (!(Date.now() - Date.parse(obras?.data) < 7 * 86400000)) {
        listaObras.textContent = 'Sem carga recente de obras para exibir. O GeoSampa cobre a capital.';
        return;
      }
      const proximas = obras.pontos.map(obra => ({ ...obra, metros: distanciaEntrePontos(ponto, obra.coordenadas) }))
        .filter(obra => obra.metros <= raioNoticias).sort((a, b) => a.metros - b.metros).slice(0, 4); // Reusa o raio de 5 km do painel.
      if (!proximas.length) listaObras.textContent = 'Nenhuma obra informada em até 5 km na base da capital.';
      for (const obra of proximas) {
        const titulo = 'Obra informada' + (obra.tipo ? ' · ' + obra.tipo.toLocaleLowerCase('pt-BR') : '');
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.textContent = `${titulo} · ${(obra.metros / 1000).toFixed(1).replace('.', ',')} km`;
        const detalhe = document.createElement('div'); // Exibe os dados como texto, sem interpretar HTML da fonte.
        detalhe.textContent = [titulo, obra.responsavel, 'Carga de ' + obras.data.split('-').reverse().join('/')].filter(Boolean).join(' · ');
        const popup = new maplibregl.Popup({ offset: 24 }).setDOMContent(detalhe);
        const marcador = new maplibregl.Marker({ color: '#b85e09' }).setLngLat(obra.coordenadas).setPopup(popup).addTo(mapa);
        marcadoresObras.push(marcador);
        botao.addEventListener('click', () => {
          mapa.flyTo({ center: obra.coordenadas, zoom: 16 }); // Centraliza o ponto oficial escolhido.
          if (!popup.isOpen()) marcador.togglePopup();
        });
        listaObras.append(botao);
      }
    } finally {
      consultandoAvisos = false; // Libera a próxima atualização.
    }
  }

  async function atualizarProximas(forcar = false) { // Busca novamente quando necessário.
    if (!posicaoProximas || !noticiasLocais || document.hidden || buscandoProximas) return; // Aguarda localização e evita sobreposição.
    const coords = posicaoProximas; // Captura a posição desta consulta.
    const ponto = [coords.longitude, coords.latitude]; // Mantém a ordem longitude e latitude.
    if (!forcar && centroConsulta && distanciaEntrePontos(centroConsulta, ponto) < 75 && Date.now() - ultimaConsulta < 30000) return; // Atualiza após 75 m ou 30 s.
    void atualizarAvisosOficiais(ponto); // Atualiza os avisos sem depender do resultado da comunidade.
    buscandoProximas = true; // Marca o início da leitura.
    centroConsulta = ponto; // Registra o ponto usado para medir deslocamento.
    ultimaConsulta = Date.now(); // Registra o horário desta leitura.
    try { // Preserva a distinção entre falta de notícias e erro.
      const itens = await noticiasLocais.buscarProximas(coords, raioNoticias, distanciaEntrePontos); // Ordena as publicações pelo raio.
      exibirProximas(itens, itens === null ? 'Entre para ver notícias próximas.' : 'Nenhuma notícia encontrada em até 5 km.'); // Mostra o resultado ou a orientação.
    } catch { exibirProximas([], 'Não foi possível carregar as notícias próximas.'); } // Informa a falha de consulta.
    finally { buscandoProximas = false; } // Libera futuras atualizações.
  }

  function acompanharProximas() { // Mantém o marcador e as notícias atualizados com leituras precisas.
    if (observadorProximas !== undefined || document.hidden) return;
    observadorProximas = navigator.geolocation.watchPosition(({ coords }) => {
      // A busca inicial e a navegação controlam o marcador enquanto estão em andamento.
      if (localizando || pontoManual || campoParaMarcar === 'localizacao' || acompanhamento !== undefined || simulacao) return;
      const anterior = ultimaPosicao;
      // Uma leitura grosseira não substitui uma posição melhor obtida nos últimos 30 segundos.
      if (anterior && Date.now() - ultimaPosicaoEm < 30000 &&
          coords.accuracy > Math.max(precisaoMaximaNavegacao, anterior.accuracy)) return;
      const mudouPrecisao = anterior && (coords.accuracy < anterior.accuracy / 2 ||
        (coords.accuracy > precisaoMaximaNavegacao && coords.accuracy > anterior.accuracy));
      const reenquadrar = mudouPrecisao &&
        distanciaEntrePontos(mapa.getCenter().toArray(), [anterior.longitude, anterior.latitude]) < 50;
      atualizarPosicao(coords);
      if (reenquadrar) enquadrarLocalizacao(coords);
      document.getElementById('mapa2-localizacao-status').textContent = mensagemPrecisaoLocalizacao(coords);
    }, erro => {
      if (erro.code === 1) pararProximas();
    }, opcoesLocalizacao);
    intervaloProximas = setInterval(atualizarProximas, 30000);
  }

  function pararProximas() { // Encerra a leitura ao sair ou ocultar a página.
    if (observadorProximas === undefined) return; // Evita limpar um observador inexistente.
    navigator.geolocation.clearWatch(observadorProximas); // Libera o acompanhamento do painel.
    clearInterval(intervaloProximas); // Encerra a atualização periódica.
    observadorProximas = undefined; // Permite voltar a acompanhar ao reabrir a aba.
  }

  function aoVoltarProximas() { // Retoma o acompanhamento quando a página volta a aparecer.
    if (document.hidden) pararProximas(); // Pausa quando a página está oculta.
    else if (posicaoProximas) acompanharProximas(); // Só retoma depois de uma localização autorizada.
  }

  document.addEventListener('visibilitychange', aoVoltarProximas); // Pausa ou retoma com a visibilidade.
  window.addEventListener('pagehide', pararProximas); // Libera o GPS ao sair.
  window.addEventListener('pageshow', aoVoltarProximas); // Retoma após voltar pelo histórico.
  exibirProximas([], 'Permita a localização para ver notícias próximas.'); // Explica o que falta antes da primeira leitura.


  // Alertas e notícias: mantêm o conteúdo dos painéis sincronizado com o mapa.
  function avisar(texto) {
    status.textContent = texto;
  }

  function selecionarAba(tipo) {
    const noticias = tipo === 'noticias';
    abaAlertas.setAttribute('aria-selected', String(!noticias));
    abaNoticias.setAttribute('aria-selected', String(noticias));
    feedAlertas.hidden = noticias;
    feedNoticias.hidden = !noticias;
    estadoFeed.textContent = noticias
      ? 'Manchetes de São Paulo e notícias da comunidade.'
      : 'Notícias da comunidade em até 5 km e seus alertas locais.';
    if (noticias) {
      atualizarFeedNoticias();
      carregarNoticias();
    }
    else atualizarFeedAlertas();
  }

  function atualizarFeedAlertas() {
    const antigos = feedAlertas.querySelectorAll('[data-alerta-local]');
    antigos.forEach(item => item.remove());
    const locais = alertasLocais?.listar() || [];
    document.querySelectorAll('.mapa2-contador').forEach(contador => {
      contador.textContent = String(3 + locais.length);
    });
    for (const alerta of locais) {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.dataset.alertaLocal = alerta.id;
      botao.dataset.tipo = alerta.tipo;
      const imagem = document.createElement('img');
      imagem.src = alerta.tipo === 'transito' ? '../assets/noticias-mapa/Bus.png'
        : alerta.tipo === 'apoio' ? '../assets/configuracoes_de_usuario/icones/svg/escudo.svg'
          : '../assets/mapTrue/bell.svg';
      imagem.alt = '';
      const texto = document.createElement('span');
      const categoria = document.createElement('small');
      categoria.textContent = alerta.tipo === 'transito' ? 'Trânsito / ônibus'
        : alerta.tipo === 'apoio' ? 'Apoio / serviço' : 'Alerta local';
      const titulo = document.createElement('strong');
      titulo.textContent = alerta.titulo;
      texto.append(categoria, titulo);
      botao.append(imagem, texto);
      feedAlertas.append(botao);
    }
  }

  function atualizarFeedNoticias() {
    feedNoticiasLocais.replaceChildren();
    const locais = noticiasLocais?.listar() || [];
    if (!locais.length) {
      const vazio = document.createElement('p');
      vazio.className = 'mapa2-lista-vazia';
      vazio.textContent = 'Ainda não há notícias no mapa. Use “Adicionar notícia” para publicar.';
      feedNoticiasLocais.append(vazio);
      return;
    }
    locais.forEach((noticia, indice) => {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.dataset.noticiaLocal = String(indice);
      const imagem = document.createElement('img');
      imagem.className = 'mapa2-noticia-miniatura';
      imagem.src = noticia.foto || new URL('../assets/mapTrue/pin.svg', urlConversaDoMapa).href; // Usa um ícone quando a notícia não tem foto.
      imagem.alt = '';
      const texto = document.createElement('span');
      const categoria = document.createElement('small');
      categoria.textContent = noticia.id ? 'Notícia da comunidade' : 'Relato neste navegador';
      const resumo = document.createElement('strong');
      resumo.textContent = noticia.texto;
      texto.append(categoria, resumo);
      botao.append(imagem, texto);
      feedNoticiasLocais.append(botao);
    });
  }

  function exibirNoticiasPublicas(artigos) {
    noticiasApiLista.replaceChildren();
    if (!artigos.length) {
      const vazio = document.createElement('p');
      vazio.textContent = 'Nenhuma manchete recente foi encontrada para as cidades pesquisadas.';
      noticiasApiLista.append(vazio);
      return;
    }
    for (const artigo of artigos) {
      const item = document.createElement('article');
      const link = document.createElement('a');
      link.href = artigo.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = artigo.titulo;
      const fonte = document.createElement('small');
      let data = '';
      const correspondencia = artigo.data.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
      if (correspondencia) {
        const [, ano, mes, dia, hora, minuto, segundo] = correspondencia;
        data = new Date(`${ano}-${mes}-${dia}T${hora}:${minuto}:${segundo}Z`).toLocaleString('pt-BR');
      }
      fonte.textContent = `${artigo.fonte}${data ? ` · ${data}` : ''}`;
      item.append(link, fonte);
      noticiasApiLista.append(item);
    }
  }

  async function carregarNoticias(forcar = false) {
    const tempoDesdeTentativa = Date.now() - noticiasTentadaEm;
    if (carregandoNoticias) return;
    if (forcar && noticiasTentadaEm && tempoDesdeTentativa < 5000) {
      noticiasApiStatus.textContent = 'Aguarde alguns segundos antes de atualizar novamente.';
      return;
    }
    if ((!forcar && Date.now() - noticiasCarregadasEm < 5 * 60 * 1000 &&
      noticiasApiLista.childElementCount > 0) ||
      (!forcar && tempoDesdeTentativa < 60 * 1000)) return;
    carregandoNoticias = true;
    noticiasTentadaEm = Date.now();
    noticiasAtualizar.disabled = true;
    noticiasApiStatus.textContent = 'Buscando notícias recentes em cidades do Estado de São Paulo…';
    const controlador = new AbortController();
    let expirou = false;
    const temporizador = setTimeout(() => {
      expirou = true;
      controlador.abort();
    }, 15000);
    try {
      const artigos = await buscarNoticiasEstado({ signal: controlador.signal });
      exibirNoticiasPublicas(artigos);
      noticiasCarregadasEm = Date.now();
      noticiasApiStatus.textContent = 'Resultados dos últimos 7 dias; confira a localização e a matéria na fonte.';
    } catch (erro) {
      if (erro.name === 'AbortError' && !expirou) return;
      console.error('Erro ao carregar notícias externas:', erro);
      noticiasApiStatus.textContent = erro.message.includes('HTTP 429')
        ? 'A fonte limitou temporariamente as consultas. Tente novamente mais tarde.'
        : expirou
          ? 'A fonte demorou para responder e pode estar temporariamente limitada. Tente novamente mais tarde.'
          : 'Não foi possível carregar as notícias agora. Confira a conexão e tente atualizar.';
    } finally {
      clearTimeout(temporizador);
      carregandoNoticias = false;
      noticiasAtualizar.disabled = false;
    }
  }

  // Busca: fornece sugestões de locais e valida endereços antes de traçar rotas.
  function configurarSugestoes(campo) {
    let espera, controlador, selecionando = false;
    const resultados = new Map();
    sugestoes.set(campo, resultados);
    const lista = document.createElement('div');
    const datalist = campo.list;
    lista.id = datalist.id;
    lista.className = 'mapa2-sugestoes';
    lista.setAttribute('role', 'group');
    lista.setAttribute('aria-label', 'Sugestões para ' + campo.getAttribute('aria-label'));
    lista.hidden = true;
    campo.removeAttribute('list');
    datalist.remove();
    campo.setAttribute('aria-controls', lista.id);
    const ancora = campo === campoPartida ? campo.closest('.mapa2-partida') : campo.closest('label');
    if (ancora) ancora.after(lista);
    else busca.append(lista);

    const fechar = () => {
      clearTimeout(espera);
      controlador?.abort();
      lista.hidden = true;
    };

    function informar(mensagem) {
      const texto = document.createElement('p');
      texto.setAttribute('role', 'status');
      texto.textContent = mensagem;
      lista.replaceChildren(texto);
      lista.hidden = false;
    }

    function fecharAoSair(evento) {
      if (evento.relatedTarget !== campo && !lista.contains(evento.relatedTarget)) fechar();
    }
    campo.addEventListener('focusout', fecharAoSair);
    lista.addEventListener('focusout', fecharAoSair);
    campo.addEventListener('keydown', evento => {
      if (evento.key === 'Escape') fechar();
      if (evento.key !== 'ArrowDown' || lista.hidden) return;
      const primeiro = lista.querySelector('button');
      if (!primeiro) return;
      evento.preventDefault();
      primeiro.focus();
    });
    lista.addEventListener('keydown', evento => {
      if (evento.key === 'Escape') {
        fechar();
        campo.focus();
        return;
      }
      if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp') return;
      const botoes = [...lista.querySelectorAll('button')];
      const indice = botoes.indexOf(document.activeElement);
      if (indice < 0 || !botoes.length) return;
      evento.preventDefault();
      const deslocamento = evento.key === 'ArrowDown' ? 1 : -1;
      botoes[(indice + deslocamento + botoes.length) % botoes.length].focus();
    });

    campo.addEventListener('input', () => {
      if (selecionando) return;
      fechar();
      const consulta = campo.value.trim();
      if (resultados.has(consulta)) return;
      resultados.clear();
      if (!mapa || consulta.length < 3) return;
      espera = setTimeout(async () => {
        if (document.activeElement !== campo) return;
        controlador = new AbortController();
        const { signal } = controlador;
        const proximidade = mapa.getCenter().toArray();
        informar('Buscando sugestões…');
        try {
          const itens = await buscarLocaisMapa(consulta, proximidade, { signal });
          if (signal.aborted || campo.value.trim() !== consulta) return;
          lista.replaceChildren();
          for (const item of itens) {
            const nome = item.place_name || item.text;
            if (!nome || resultados.has(nome)) continue;
            const resultado = { ...item, avisoEndereco: alertaNumero(consulta, item) };
            resultados.set(nome, resultado);
            const botao = document.createElement('button');
            botao.type = 'button';
            botao.className = 'mapa2-sugestao';
            botao.setAttribute('aria-label', nome);
            const icone = document.createElement('span');
            icone.className = 'mapa2-sugestao-icone';
            icone.setAttribute('aria-hidden', 'true');
            const texto = document.createElement('span');
            texto.className = 'mapa2-sugestao-texto';
            const titulo = document.createElement('strong');
            titulo.textContent = item.text || nome.split(',')[0];
            const detalhe = document.createElement('small');
            const categorias = item.properties?.categories || [];
            const categoria = categorias.find(tipo => ['supermarket', 'restaurant', 'cafe', 'pharmacy', 'fuel', 'hospital', 'school', 'bank'].includes(tipo));
            const rotulos = {
              supermarket: 'Supermercado',
              restaurant: 'Restaurante',
              cafe: 'Café',
              pharmacy: 'Farmácia',
              fuel: 'Posto de combustível',
              hospital: 'Hospital',
              school: 'Escola',
              bank: 'Banco'
            };
            const endereco = item.place_name && item.text && item.place_name.startsWith(item.text)
              ? item.place_name.slice(item.text.length).replace(/^,?\s*/, '')
              : item.place_name !== item.text ? item.place_name : '';
            detalhe.textContent = [rotulos[categoria] || '', endereco, resultado.avisoEndereco].filter(Boolean).join(' · ');
            texto.append(titulo, detalhe);
            botao.append(icone, texto);
            botao.addEventListener('click', () => {
              campo.value = nome;
              selecionando = true;
              campo.dispatchEvent(new Event('input', { bubbles: true }));
              selecionando = false;
              resultados.clear();
              resultados.set(nome, resultado);
              fechar();
              campo.focus();
              if (campo === campoBusca) busca.requestSubmit();
            });
            lista.append(botao);
          }
          if (!resultados.size) informar('Nenhum local encontrado. Tente outro nome ou inclua a cidade.');
        } catch (erro) {
          if (!signal.aborted) informar(erro.message || 'Sugestões indisponíveis. Você ainda pode confirmar a busca ou marcar o ponto no mapa.');
        }
      }, 240);
    });
  }

  function numeroEndereco(consulta) {
    const semCep = consulta.replace(/\b\d{5}-?\d{3}\b/g, '');
    return semCep.match(/(?:^|[\s,])([0-9]{1,5}[a-z]?)(?=[\s,]|$)/i)?.[1];
  }

  function alertaNumero(consulta, resultado) {
    if (resultado.pontoExplicito || consultaLocalCompleta(consulta)) return '';
    if (resultado.avisoEndereco) return resultado.avisoEndereco;
    const numero = numeroEndereco(consulta);
    const numeroEncontrado = String(resultado.address ?? resultado.properties?.housenumber ?? '');
    return numero && numero.toLowerCase() !== numeroEncontrado.trim().toLowerCase()
      ? `Número ${numero} não confirmado. O ponto retornado é aproximado. Confira o endereço ou marque a entrada no mapa.` : '';
  }

  function palavrasDaRua(texto) {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .match(/[a-z]+/g)?.filter(palavra => !/^(rua|r|avenida|av|travessa|alameda|estrada|de|da|do|das|dos)$/.test(palavra)) || [];
  }

  let indiceDiadema;
  async function buscarNumeroEmDiadema(consulta, palavras, numero, [lng, lat]) {
    const explicitaDiadema = /\bdiadema\b/i.test(consulta);
    const cep = consulta.match(/\b\d{5}-?\d{3}\b/)?.[0].replace('-', '');
    const pertoDeDiadema = lng > -46.69 && lng < -46.56 && lat > -23.77 && lat < -23.64;
    if (!explicitaDiadema && !pertoDeDiadema && !cep?.startsWith('099')) return [];

    if (!indiceDiadema) {
      indiceDiadema = fetch('../assets/mapa/enderecos-diadema.json')
        .then(resposta => {
          if (!resposta.ok) throw new Error('Índice de Diadema indisponível.');
          return resposta.json();
        })
        .catch(() => {
          indiceDiadema = undefined;
          return [];
        });
    }

    const termos = palavras.filter(palavra => palavra !== 'diadema' && palavra !== 'sp');
    if (!termos.length) return [];
    const qualificadores = palavrasDaRua(consulta.split(',').slice(1).join(' '))
      .filter(palavra => !['diadema', 'sp', 'sao', 'paulo', 'brasil'].includes(palavra));
    const encontrados = [];
    for (const [rua, bairro, cepLocal, numeros] of await indiceDiadema) {
      const pontos = numeros[numero.toLowerCase()];
      if (!pontos || (cep && cep !== cepLocal)) continue;
      const nome = palavrasDaRua(rua);
      if (!termos.every(termo => nome.includes(termo))) continue;
      const local = palavrasDaRua(bairro);
      if (!qualificadores.every(termo => local.includes(termo))) continue;

      const endereco = [rua + ', ' + numero, bairro, 'Diadema - SP'].filter(Boolean).join(', ');
      const coordenadas = pontos.map(([x, y]) => [x / 1e6, y / 1e6]);
      coordenadas.sort(([ax, ay], [bx, by]) => Math.hypot(ax - lng, ay - lat) - Math.hypot(bx - lng, by - lat));
      for (const [indice, center] of coordenadas.entries()) {
        const multiplo = coordenadas.length > 1;
        const detalhe = multiplo ? ` · ponto ${indice + 1} de ${coordenadas.length}` : '';
        encontrados.push({
          center, address: numero, place_name: endereco + ' · IBGE' + detalhe,
          avisoEndereco: multiplo ? 'O IBGE tem vários pontos para esse número. Confira a entrada no mapa.' : '',
          relevancia: nome.length - termos.length,
        });
      }
    }
    return encontrados.sort((a, b) => a.relevancia - b.relevancia).slice(0, 8);
  }

  async function buscarEnderecos(consulta, proximidade, opcoes) {
    const numero = numeroEndereco(consulta);
    if (!numero) {
      return buscarSugestoesNoMapa(consulta, proximidade, opcoes);
    }

    const trechoRua = consulta.split(',')[0].replace(/\b\d{5}-?\d{3}\b/g, '')
      .replace(/\b\d{1,5}[a-z]?\b/gi, '');
    const palavras = palavrasDaRua(trechoRua);
    if (!palavras.length) return buscarSugestoesNoMapa(consulta, proximidade, opcoes);

    const cadastrados = await buscarNumeroEmDiadema(consulta, palavras, numero, proximidade);
    opcoes.signal?.throwIfAborted();
    if (cadastrados.length) return cadastrados;

    const [lng, lat] = proximidade;
    const temLocalidade = consulta.split(',').slice(1).some(trecho => /\p{L}{3,}/u.test(trecho))
      || /\b\d{5}-?\d{3}\b/.test(consulta);
    const restricao = temLocalidade ? {} : { limites: [lng - 0.07, lat - 0.07, lng + 0.07, lat + 0.07] };
    const filtrarRua = itens => itens.filter(item => {
      const nome = palavrasDaRua((item.place_name || item.text || '').split(',')[0]);
      return palavras.every(palavra => nome.includes(palavra));
    });
    const resultados = filtrarRua(await buscarSugestoesNoMapa(consulta, proximidade, { ...opcoes, ...restricao }));
    if (resultados.some(item => !alertaNumero(consulta, item))) {
      return resultados.sort((a, b) => Number(Boolean(alertaNumero(consulta, a))) - Number(Boolean(alertaNumero(consulta, b))));
    }

    const sufixo = consulta.includes(',') ? consulta.slice(consulta.indexOf(',')) : '';
    const buscaRua = palavras.join(' ') + sufixo;
    const aproximados = filtrarRua(await buscarSugestoesNoMapa(buscaRua, proximidade, { ...opcoes, ...restricao }));
    const trecho = palavras.join(' ');
    const correspondeEmSequencia = item => {
      const nome = palavrasDaRua((item.place_name || item.text || '').split(',')[0]).join(' ');
      return (' ' + nome + ' ').includes(' ' + trecho + ' ');
    };
    return [...aproximados, ...resultados].sort((a, b) =>
      Number(correspondeEmSequencia(b)) - Number(correspondeEmSequencia(a)));
  }

  function pareceEndereco(consulta) {
    return /^(?:rua|r\.|avenida|av\.|travessa|alameda|estrada|rodovia|praça|praca|largo|via)(?:\s|$)/i.test(consulta)
      || /\b\d{5}-?\d{3}\b/.test(consulta);
  }

  function consultaLocalCompleta(consulta) {
    const partes = consulta.split(',').map(parte => parte.trim());
    if (partes.length < 4 || !/\b\d{5}-?\d{3}\b/.test(consulta) || pareceEndereco(partes[0])) return '';
    const indiceRua = partes.slice(1).findIndex(parte =>
      /^(?:rua|r\.|avenida|av\.|travessa|alameda|estrada|rodovia|praça|praca|largo|via)(?:\s|$)/i.test(parte));
    const cidade = indiceRua >= 0 ? partes[indiceRua + 2] : '';
    return partes[0] && cidade && !/\d/.test(cidade) ? `${partes[0]}, ${cidade}` : '';
  }

  async function buscarLocaisMapa(consulta, proximidade, opcoes) {
    const ponto = interpretarPontoMapa(consulta);
    if (ponto) return [ponto];
    const busca = consultaLocalCompleta(consulta) || consulta;
    if (busca === consulta && pareceEndereco(consulta)) return buscarEnderecos(consulta, proximidade, opcoes);
    const [locais, gerais] = await Promise.all([
      buscarSugestoesNoMapa(busca, proximidade, { ...opcoes, tipos: 'poi', limite: 8 }),
      buscarSugestoesNoMapa(busca, proximidade, { ...opcoes, limite: 8 })
    ]);
    opcoes.signal?.throwIfAborted();
    const normalizar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
    const termo = normalizar(consulta);
    const localidade = gerais.find(item =>
      item.place_type?.some(tipo => ['municipality', 'locality', 'subregion', 'region'].includes(tipo))
      && normalizar(item.text || '') === termo);
    if (localidade) return [localidade, ...locais.filter(item => item.place_name !== localidade.place_name)].slice(0, 8);
    return locais.length ? locais : gerais;
  }

  async function resolverEndereco(campo, consulta, proximidade) {
    const escolhido = sugestoes.get(campo)?.get(consulta);
    if (escolhido) return escolhido;
    return (await buscarLocaisMapa(consulta, proximidade, { autocomplete: false }))[0];
  }

  [campoBusca, campoPartida, campoDestino].forEach(configurarSugestoes);

  function mostrarDialogo(titulo, texto) {
    dialogo.querySelector('h2').textContent = titulo;
    dialogo.querySelector('p').textContent = texto;
    dialogo.showModal();
  }

  // Cria o mapa 3D; as camadas históricas são adicionadas após o carregamento do estilo.
  try {
    mapa = criarMapa('mapa2-canvas', centro, 4, { tema: 'streets-v2-dark', inclinacao: 60, rotacao: -20 });
    mapa.on('rotatestart', evento => {
      if (evento.originalEvent) seguirDirecao = false;
    });
    mapa.on('load', () => {
      pronto = true;
      aplicarRelevo(); // Aplica uma seleção feita antes do carregamento.
      if (status.dataset.erroMapa) {
        delete status.dataset.erroMapa;
        avisar('');
      }
      mapa.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right');
      if (ultimaPosicao) desenharPrecisao(ultimaPosicao);
      // Fontes e camadas só podem ser adicionadas depois que o estilo do mapa carrega.
      atualizarRelevoOcorrencias = iniciarCamadaOcorrencias(mapa, () => modoVisual3d);
      iniciarCamadaAlagamentos(mapa);
    });
    mapa.on('error', () => {
      if (!pronto && !status.textContent) {
        status.dataset.erroMapa = 'true';
        avisar('O mapa não carregou. Confira a conexão e recarregue a página.');
      }
    });

  } catch (erro) {
    console.error('Falha ao iniciar o mapa:', erro); // Registra a causa da falha.
    avisar('O mapa interativo está indisponível neste navegador.');
    area.classList.add('mapa2-sem-canvas');
    document.querySelectorAll('.mapa2-camadas button, .mapa2-camadas-opcoes input, .mapa2-controles button').forEach(botao => { botao.disabled = true; });
  }

  alertasLocais = mapa ? configurarAlertasLocais(mapa, avisar) : null;

  busca.addEventListener('submit', async evento => {
    evento.preventDefault();
    const consulta = busca.elements.local.value.trim();
    const botao = busca.querySelector('button');
    if (!mapa || !consulta || botao.disabled) return;
    botao.disabled = true;
    cancelarBuscaLocalizacao?.();
    ultimoResultadoBusca = undefined;
    usarPontoBusca.hidden = true;
    avisar('Buscando local…');
    try {
      const resultado = await resolverEndereco(campoBusca, consulta, mapa.getCenter().toArray());
      if (!resultado?.center) {
        avisar('Nenhum lugar encontrado.');
        return;
      }
      marcadorBusca?.remove();
      const nome = resultado.place_name || resultado.text || consulta;
      marcadorBusca = new maplibregl.Marker().setLngLat(resultado.center)
        .setPopup(new maplibregl.Popup().setText(nome)).addTo(mapa);
      mapa.flyTo({ center: resultado.center, zoom: 18 });
      ultimoResultadoBusca = resultado;
      usarPontoBusca.textContent = resultado.pontoExplicito
        ? 'Usar ponto encontrado como minha posição' : 'Ajustar ponto encontrado no mapa';
      usarPontoBusca.hidden = false;
      const escolhido = sugestoes.get(campoBusca)?.get(consulta);
      avisar([nome, escolhido?.avisoEndereco ?? alertaNumero(consulta, resultado)].filter(Boolean).join(' · '));
    } catch (erro) {
      avisar(erro.message || 'Não foi possível buscar esse local.');
    } finally {
      botao.disabled = false;
    }
  });

  // Desenho de rotas e transporte público: itinerários selecionados usam a mesma camada.
  function desenharRota(geometria) {
    const dados = { type: 'Feature', properties: {}, geometry: geometria };
    const fonte = mapa.getSource('trajeto');
    if (fonte) {
      fonte.setData(dados);
    } else {
      mapa.addSource('trajeto', { type: 'geojson', data: dados });
      mapa.addLayer({ id: 'trajeto-borda', type: 'line', source: 'trajeto', paint: { 'line-color': '#fff', 'line-width': 9 }, layout: { 'line-join': 'round', 'line-cap': 'round' } });
      mapa.addLayer({ id: 'trajeto-linha', type: 'line', source: 'trajeto', paint: { 'line-color': '#04ca8e', 'line-width': 5 }, layout: { 'line-join': 'round', 'line-cap': 'round' } });
    }
    definirCamada('rotas', true); // Mostra o novo trajeto e marca a opção em Camadas.
    const limites = new maplibregl.LngLatBounds();
    const linhas = geometria.type === 'MultiLineString' ? geometria.coordinates : [geometria.coordinates];
    linhas.flat().forEach(coordenada => limites.extend(coordenada));
    const caixa = area.getBoundingClientRect();
    const painel = rota.getBoundingClientRect();
    const compacto = window.matchMedia('(max-width: 56rem)').matches;
    const padding = compacto
      ? { top: Math.min(painel.bottom - caixa.top + 16, caixa.height / 2), right: 56, bottom: 64, left: 28 }
      : { top: 72, right: 72, bottom: 48, left: Math.min(painel.right - caixa.left + 20, caixa.width / 2) };
    mapa.fitBounds(limites, {
      padding,
      maxZoom: 16,
      pitch: mapa.getPitch(),
      bearing: mapa.getBearing(),
    });
  }

  function decodificarPolyline(encoded) {
    let indice = 0;
    let latitude = 0;
    let longitude = 0;
    const coordenadas = [];
    const lerDelta = () => {
      let resultado = 0;
      let deslocamento = 0;
      let byte;
      do {
        if (indice >= encoded.length) throw new Error('Geometria de transporte incompleta.');
        byte = encoded.charCodeAt(indice++) - 63;
        if (byte < 0 || byte > 63) throw new Error('Geometria de transporte inválida.');
        resultado |= (byte & 0x1f) << deslocamento;
        deslocamento += 5;
      } while (byte >= 0x20);
      return resultado & 1 ? ~(resultado >> 1) : resultado >> 1;
    };
    while (indice < encoded.length) {
      latitude += lerDelta();
      longitude += lerDelta();
      const coordenada = [longitude / 1e6, latitude / 1e6];
      if (!Number.isFinite(coordenada[0]) || !Number.isFinite(coordenada[1]) ||
        Math.abs(coordenada[0]) > 180 || Math.abs(coordenada[1]) > 90) {
        throw new Error('Geometria de transporte fora dos limites.');
      }
      coordenadas.push(coordenada);
    }
    return coordenadas;
  }

  function geometriaItinerario(itinerario) {
    const linhas = itinerario.legs
      .map(perna => perna.legGeometry?.points)
      .filter(pontos => typeof pontos === 'string' && pontos.length)
      .map(decodificarPolyline)
      .filter(coordenadas => coordenadas.length > 1);
    if (!linhas.length) throw new Error('O itinerário não contém geometria para exibir.');
    return { type: 'MultiLineString', coordinates: linhas };
  }

  function extremosGeometria(geometria) {
    const linhas = geometria.type === 'MultiLineString' ? geometria.coordinates : [geometria.coordinates];
    const validas = linhas.filter(linha => linha.length);
    return [validas[0][0], validas.at(-1).at(-1)];
  }

  function marcarExtremosRota(origem, chegada, geometria) {
    marcadoresRota.forEach(marcador => marcador.remove());
    marcadoresRota = [];
    const extremos = extremosGeometria(geometria);
    for (const [indice, lugar] of [origem, chegada].entries()) {
      const cor = indice === 0 ? '#1268f6' : '#b82f29';
      const posicao = pontoDeRegiao(lugar) ? extremos[indice] : lugar.center;
      const marcador = new maplibregl.Marker({ color: cor }).setLngLat(posicao)
        .setPopup(new maplibregl.Popup().setText(lugar.place_name || lugar.text)).addTo(mapa);
      marcadoresRota.push(marcador);
    }
  }

  function pontoDeRegiao(lugar) {
    return lugar.place_type?.some(tipo => [
      'municipality', 'municipal_district', 'joint_municipality', 'locality', 'neighbourhood',
    ].includes(tipo));
  }

  function confirmarEnderecos(origem, chegada, partida, destino) {
    const nomeOrigem = origem.place_name || origem.text;
    const nomeDestino = chegada.place_name || chegada.text;
    const avisos = [
      [origem, chegada].some(pontoDeRegiao)
        ? 'Para cidade ou bairro, a rota usa uma via acessível perto do ponto de referência da região.' : '',
      origem === partidaLocalizada && origem.accuracy > precisaoMaximaNavegacao
        ? `A partida usa GPS aproximado (margem de erro de cerca de ${Math.round(origem.accuracy)} m). Confira o ponto antes de seguir.` : '',
      origem === partidaLocalizada ? '' : alertaNumero(partida, origem),
      chegada === destinoMarcado ? '' : alertaNumero(destino, chegada),
    ].filter(Boolean);
    confirmarRota.querySelector('p').textContent = [`Partida: ${nomeOrigem}`, `Destino: ${nomeDestino}`, ...avisos].join('\n');
    confirmarRota.returnValue = '';
    confirmarRota.showModal();
    return new Promise(resolver => {
      confirmarRota.addEventListener('close', () => resolver(confirmarRota.returnValue === 'confirmar'), { once: true });
    });
  }

  // Transporte público: consulta paradas e horários programados perto do mapa.
  function mostrarPainelTransporte(aberto) {
    mostrarSidebar(true);
    painelTransporte.hidden = !aberto;
    document.querySelector('[data-acao="transporte-publico"]')
      .setAttribute('aria-expanded', String(aberto));
    if (aberto && Date.now() - paradasTransporteCarregadasEm > 120000) carregarParadasTransporte();
  }

  function limparMarcadoresTransporte() {
    marcadoresTransporte.forEach(marcador => marcador.remove());
    marcadoresTransporte = [];
  }

  function distanciaMetros(origem, destino) {
    const radianos = valor => valor * Math.PI / 180;
    const deltaLatitude = radianos(destino.lat - origem.lat);
    const deltaLongitude = radianos(destino.lon - origem.lon);
    const latitudeOrigem = radianos(origem.lat);
    const latitudeDestino = radianos(destino.lat);
    const a = Math.sin(deltaLatitude / 2) ** 2 +
      Math.cos(latitudeOrigem) * Math.cos(latitudeDestino) * Math.sin(deltaLongitude / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function modosDaParada(parada) {
    return (parada.modes || []).filter(modo => modosTransportePublico.includes(modo));
  }

  function rotuloModo(modo) {
    return nomesModosTransporte[modo] || modo;
  }

  function adicionarMarcadorParada(parada, modo) {
    const marcador = document.createElement('button');
    marcador.type = 'button';
    marcador.className = 'mapa2-parada-marcador';
    marcador.dataset.modo = modo;
    marcador.textContent = modo === 'REGIONAL_RAIL' ? 'T' : modo === 'SUBWAY' ? 'M' : 'B';
    marcador.setAttribute('aria-label', `${parada.name}: ${rotuloModo(modo)}`);

    const conteudo = document.createElement('div');
    conteudo.className = 'mapa2-parada-popup';
    const nome = document.createElement('strong');
    nome.textContent = parada.name;
    const tipo = document.createElement('p');
    tipo.textContent = rotuloModo(modo);
    const acao = document.createElement('button');
    acao.type = 'button';
    acao.textContent = 'Ver próximos horários';
    acao.addEventListener('click', () => {
      mostrarPainelTransporte(true);
      consultarHorariosParada(parada, modo, acao);
    });
    conteudo.append(nome, tipo, acao);

    const popup = new maplibregl.Popup({ offset: 16 }).setDOMContent(conteudo);
    const instancia = new maplibregl.Marker({ element: marcador, anchor: 'bottom' })
      .setLngLat([parada.lon, parada.lat]).setPopup(popup).addTo(mapa);
    marcadoresTransporte.push(instancia);
  }

  async function carregarParadasTransporte() {
    if (!mapa) {
      estadoTransporte.textContent = 'O mapa ainda está carregando.';
      return;
    }
    const requisicao = ++geracaoConsultaParadas;
    geracaoConsultaHorarios += 1;
    botaoAtualizarTransporte.disabled = true;
    estadoTransporte.textContent = 'Buscando paradas de ônibus, metrô e trem próximas…';
    listaParadasTransporte.replaceChildren();
    painelHorariosTransporte.hidden = true;
    limparMarcadoresTransporte();
    try {
      const limites = mapa.getBounds();
      const centroMapa = mapa.getCenter();
      const meiaLatitude = Math.max(0.005, Math.min((limites.getNorth() - limites.getSouth()) / 2, 0.03));
      const meiaLongitude = Math.max(0.005, Math.min((limites.getEast() - limites.getWest()) / 2, 0.03));
      const parametros = new URLSearchParams({
        min: `${centroMapa.lat - meiaLatitude},${centroMapa.lng - meiaLongitude}`,
        max: `${centroMapa.lat + meiaLatitude},${centroMapa.lng + meiaLongitude}`,
        zoom: String(Math.round(Math.min(mapa.getZoom(), 16))),
      });
      const resposta = await fetch(`https://api.transitous.org/api/v6/map/stops?${parametros}`, {
        signal: AbortSignal.timeout(12000),
      });
      if (!resposta.ok) throw new Error('Serviço de paradas indisponível.');
      const dados = await resposta.json();
      if (!Array.isArray(dados)) throw new Error('Resposta de paradas inválida.');
      if (requisicao !== geracaoConsultaParadas) return;
      paradasTransporteCarregadasEm = Date.now();

      const paradas = dados.filter(parada => typeof parada.stopId === 'string' &&
        Number.isFinite(parada.lat) && Number.isFinite(parada.lon) && modosDaParada(parada).length)
        .map(parada => ({ ...parada, distancia: distanciaMetros(
          { lat: centroMapa.lat, lon: centroMapa.lng }, { lat: parada.lat, lon: parada.lon },
        ) }))
        .sort((a, b) => a.distancia - b.distancia);
      const visiveis = paradas.slice(0, 20);
      if (!visiveis.length) {
        estadoTransporte.textContent = 'Nenhuma parada de ônibus, metrô ou trem foi encontrada nesta área.';
        return;
      }

      for (const parada of visiveis) {
        const modo = modosDaParada(parada)[0];
        const item = document.createElement('article');
        item.className = 'mapa2-transporte-parada';
        const nome = document.createElement('strong');
        nome.textContent = parada.name || 'Parada sem nome';
        const detalhe = document.createElement('small');
        detalhe.textContent = `${modosDaParada(parada).map(rotuloModo).join(' · ')} · ${Math.round(parada.distancia)} m`;
        const acao = document.createElement('button');
        acao.type = 'button';
        acao.textContent = 'Horários';
        acao.addEventListener('click', () => consultarHorariosParada(parada, modo, acao));
        item.append(nome, detalhe, acao);
        listaParadasTransporte.append(item);
        adicionarMarcadorParada(parada, modo);
      }
      estadoTransporte.textContent = `Exibindo ${visiveis.length} de ${paradas.length} paradas próximas ao centro do mapa.`;
    } catch {
      if (requisicao !== geracaoConsultaParadas) return;
      estadoTransporte.textContent = 'Não foi possível carregar as paradas. Verifique a conexão e tente atualizar.';
    } finally {
      if (requisicao === geracaoConsultaParadas) botaoAtualizarTransporte.disabled = false;
    }
  }

  function formatarHoraTransporte(valor) {
    if (!valor) return 'Horário indisponível';
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return 'Horário indisponível';
    return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(data);
  }

  async function consultarHorariosParada(parada, modo, botao) {
    const requisicao = ++geracaoConsultaHorarios;
    painelHorariosTransporte.hidden = false;
    tituloHorariosTransporte.textContent = `Próximos horários · ${parada.name || 'Parada'}`;
    estadoHorariosTransporte.textContent = 'Consultando horários programados…';
    listaHorariosTransporte.replaceChildren();
    if (botao) botao.disabled = true;
    try {
      const parametros = new URLSearchParams({
        stopId: parada.stopId,
        n: '6',
        time: new Date().toISOString(),
        arriveBy: 'false',
        direction: 'LATER',
        mode: modo,
      });
      const resposta = await fetch(`https://api.transitous.org/api/v6/stoptimes?${parametros}`, {
        signal: AbortSignal.timeout(12000),
      });
      if (!resposta.ok) throw new Error('Serviço de horários indisponível.');
      const dados = await resposta.json();
      if (!Array.isArray(dados.stopTimes)) throw new Error('Resposta de horários inválida.');
      if (requisicao !== geracaoConsultaHorarios) return;
      if (!dados.stopTimes.length) {
        estadoHorariosTransporte.textContent = 'Não há horários publicados para esta parada e este meio de transporte.';
        return;
      }

      for (const horario of dados.stopTimes) {
        const partida = horario.place?.scheduledDeparture || horario.place?.departure ||
          horario.place?.scheduledArrival || horario.place?.arrival;
        const linha = horario.displayName || horario.routeShortName || horario.routeLongName || rotuloModo(horario.mode);
        const item = document.createElement('div');
        item.className = 'mapa2-transporte-horario';
        const hora = document.createElement('time');
        hora.textContent = formatarHoraTransporte(partida);
        if (partida && !Number.isNaN(new Date(partida).getTime())) hora.dateTime = new Date(partida).toISOString();
        const detalhe = document.createElement('span');
        detalhe.textContent = [linha, horario.headsign].filter(Boolean).join(' · ');
        item.append(hora, detalhe);
        listaHorariosTransporte.append(item);
      }
      estadoHorariosTransporte.textContent = 'Horários de tabela; o serviço não fornece previsão em tempo real para estas viagens.';
    } catch {
      if (requisicao !== geracaoConsultaHorarios) return;
      estadoHorariosTransporte.textContent = 'Não foi possível consultar os horários desta parada. Tente novamente.';
    } finally {
      if (botao) botao.disabled = false;
    }
  }

  function formatarDuracaoTransporte(segundos) {
    const minutos = Math.max(1, Math.round(segundos / 60));
    const horas = Math.floor(minutos / 60);
    const restante = minutos % 60;
    return horas ? `${horas} h${restante ? ` ${restante} min` : ''}` : `${minutos} min`;
  }

  function rotuloBaldeacoes(quantidade) {
    return `${quantidade} ${quantidade === 1 ? 'baldeação' : 'baldeações'}`;
  }

  function selecionarItinerario(indice, origem, chegada) {
    const itinerario = itinerariosTransporte[indice];
    const geometria = geometriaItinerario(itinerario);
    desenharRota(geometria);
    marcarExtremosRota(origem, chegada, geometria);
    trajetoAtual = undefined;
    usandoHabitual = false;
    iniciarRota.disabled = true;
    iniciarRota.title = 'Acompanhamento de transporte público em tempo real não está disponível.';
    atualizarAcoesHabituais();
    const linhas = itinerario.legs.filter(perna => perna.mode !== 'WALK')
      .map(perna => perna.displayName || perna.routeLongName || perna.routeShortName || rotuloModo(perna.mode));
    const baldeacoes = Number.isFinite(itinerario.transfers) ? itinerario.transfers : 0;
    const duracao = formatarDuracaoTransporte(itinerario.duration || 0);
    avisar(`${formatarHoraTransporte(itinerario.startTime)}–${formatarHoraTransporte(itinerario.endTime)} · ${duracao} · ${rotuloBaldeacoes(baldeacoes)} · horários programados, sem tempo real.`);
    avaliacaoRota.textContent = linhas.join(' → ');
    [...listaItinerarios.querySelectorAll('button')].forEach((botao, posicao) => {
      botao.setAttribute('aria-pressed', String(posicao === indice));
    });
  }

  function exibirItinerariosTransporte(itinerarios, origem, chegada) {
    itinerariosTransporte = itinerarios;
    itinerariosPainel.hidden = false;
    listaItinerarios.replaceChildren();
    itinerarios.forEach((itinerario, indice) => {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'mapa2-itinerario';
      botao.setAttribute('aria-pressed', 'false');
      const titulo = document.createElement('strong');
      titulo.textContent = `${formatarHoraTransporte(itinerario.startTime)}–${formatarHoraTransporte(itinerario.endTime)} · ${formatarDuracaoTransporte(itinerario.duration || 0)}`;
      const pernas = itinerario.legs.filter(perna => perna.mode !== 'WALK');
      const linhas = pernas.map(perna => perna.displayName || perna.routeLongName ||
        perna.routeShortName || rotuloModo(perna.mode));
      const detalhe = document.createElement('span');
      detalhe.textContent = linhas.join(' → ') || 'Caminhada até o transporte';
      const baldeacoes = document.createElement('small');
      baldeacoes.textContent = `${rotuloBaldeacoes(Number.isFinite(itinerario.transfers) ? itinerario.transfers : 0)} · horários programados`;
      botao.append(titulo, detalhe, baldeacoes);
      botao.addEventListener('click', () => {
        try {
          selecionarItinerario(indice, origem, chegada);
        } catch {
          avisar('A geometria desta opção não pôde ser exibida. Escolha outra alternativa.');
        }
      });
      listaItinerarios.append(botao);
    });
    selecionarItinerario(0, origem, chegada);
  }

  async function calcularRotaTransportePublico(origem, chegada) {
    const modos = [...filtrosTransporte.querySelectorAll('input:checked')].map(input => input.value);
    if (!modos.length) {
      avisar('Selecione ao menos um meio de transporte público.');
      return;
    }
    const restante = proximaConsultaRota - Date.now();
    if (restante > 0) await new Promise(resolver => setTimeout(resolver, restante));
    proximaConsultaRota = Date.now() + 1000;
    const parametros = new URLSearchParams({
      fromPlace: `${origem.center[1]},${origem.center[0]}`,
      toPlace: `${chegada.center[1]},${chegada.center[0]}`,
      time: new Date().toISOString(),
      transitModes: modos.join(','),
      directModes: 'WALK',
      searchWindow: '3600',
      numItineraries: '4',
      maxItineraries: '4',
      maxTransfers: '4',
      radius: '1200',
      timetableView: 'false',
      timeout: '15',
    });
    const resposta = await fetch(`https://api.transitous.org/api/v6/plan?${parametros}`, {
      signal: AbortSignal.timeout(18000),
    });
    if (!resposta.ok) throw new Error('Planejamento de transporte indisponível.');
    const dados = await resposta.json();
    if (dados.error) throw new Error('O serviço não conseguiu planejar esta rota.');
    const itinerarios = Array.isArray(dados.itineraries) ? dados.itineraries.filter(item =>
      Array.isArray(item.legs) && item.legs.length) : [];
    if (!itinerarios.length) {
      itinerariosPainel.hidden = false;
      listaItinerarios.replaceChildren();
      const vazio = document.createElement('p');
      vazio.textContent = 'Nenhuma opção encontrada com os filtros selecionados. Tente habilitar outros meios ou ajustar os pontos.';
      listaItinerarios.append(vazio);
      avisar('Não encontramos itinerários para os meios selecionados nesta região e horário.');
      return;
    }
    exibirItinerariosTransporte(itinerarios, origem, chegada);
  }

  // Planejamento de rota: limpa resultados antigos e recalcula após mudanças nos filtros.
  function limparResultadoRota() {
    pararAcompanhamento();
    trajetoAtual = undefined;
    usandoHabitual = false;
    atualizarAcoesHabituais();
    iniciarRota.disabled = true;
    iniciarRota.title = 'Trace uma rota a pé, de bicicleta ou de carro para iniciar.';
    marcadoresRota.forEach(marcador => marcador.remove());
    marcadoresRota = [];
    itinerariosTransporte = [];
    itinerariosPainel.hidden = true;
    listaItinerarios.replaceChildren();
    avaliacaoRota.textContent = '';
    mapa?.getSource('trajeto')?.setData({ type: 'FeatureCollection', features: [] });
  }

  function atualizarFiltrosTransporte() {
    const publico = rota.elements.transporte.value === 'publico';
    filtrosTransporte.hidden = !publico;
  }

  function recalcularRotaAoAlterarTransporte() {
    limparResultadoRota();
    if (enderecosConfirmados && rota.checkValidity()) rota.requestSubmit();
    else avisar('');
  }

  atualizarFiltrosTransporte();
  transportes.addEventListener('change', () => {
    atualizarFiltrosTransporte();
    recalcularRotaAoAlterarTransporte();
  });
  filtrosTransporte.addEventListener('change', recalcularRotaAoAlterarTransporte);
  botaoAtualizarTransporte.addEventListener('click', carregarParadasTransporte);
  botaoFecharTransporte.addEventListener('click', () => mostrarPainelTransporte(false));

  rota.addEventListener('input', evento => {
    if (evento.target.name === 'partida' || evento.target.name === 'destino') {
      enderecosConfirmados = undefined;
      if (evento.target === campoDestino) destinoMarcado = undefined;
      limparResultadoRota();
    }
  });

  rota.addEventListener('submit', async evento => {
    evento.preventDefault();
    if (!pronto) {
      avisar('Aguarde o mapa interativo carregar para traçar uma rota.');
      return;
    }
    const botao = rota.querySelector('button[type="submit"]');
    if (botao.disabled || botaoLocalizarPartida.disabled) return;
    const partida = campoPartida.value.trim();
    const destino = campoDestino.value.trim();
    if (!partida || !destino) return;
    botao.disabled = true;
    campoPartida.readOnly = campoDestino.readOnly = true;
    botaoLocalizarPartida.disabled = true;
    transportes.disabled = true;
    filtrosTransporte.disabled = true;
    const modoSelecionado = rota.elements.transporte.value;
    const origemLocalizada = partidaLocalizada;
    const chegadaMarcada = destinoMarcado;
    limparResultadoRota();
    avisar('Calculando rota…');
    try {
      const proximidade = mapa.getCenter().toArray();
      const confirmados = enderecosConfirmados?.partida === partida &&
        enderecosConfirmados.destino === destino && enderecosConfirmados.origemLocalizada === origemLocalizada &&
        enderecosConfirmados.chegadaMarcada === chegadaMarcada;
      const [origem, chegada] = await Promise.all([
        confirmados ? enderecosConfirmados.origem : origemLocalizada || resolverEndereco(campoPartida, partida, proximidade),
        confirmados ? enderecosConfirmados.chegada : chegadaMarcada || resolverEndereco(campoDestino, destino, proximidade),
      ]);
      if (!origem?.center || !chegada?.center) {
        avisar('Confira se o ponto de partida e o destino estão completos.');
        return;
      }
      if (!confirmados && !await confirmarEnderecos(origem, chegada, partida, destino)) {
        avisar('Confira a partida e o destino e tente novamente.');
        return;
      }
      enderecosConfirmados = { partida, destino, origemLocalizada, chegadaMarcada, origem, chegada };
      if (modoSelecionado === 'publico') {
        await calcularRotaTransportePublico(origem, chegada);
        return;
      }
      const modo = perfis[modoSelecionado];
      const coordenadas = [origem.center.join(','), chegada.center.join(',')].join(';');
      const maisCurta = rota.elements.preferencia.value === 'curta';
      const porIluminacao = rota.elements.preferencia.value === 'iluminacao';
      const porZonas = rota.elements.preferencia.value === 'zonas';
      const restante = proximaConsultaRota - Date.now();
      if (restante > 0) await new Promise(resolver => setTimeout(resolver, restante));
      proximaConsultaRota = Date.now() + 1000;
      let limitesVia = [origem, chegada].map(lugar => {
        if (lugar === partidaLocalizada && Number.isFinite(lugar.accuracy)) {
          return Math.max(distanciaMaximaVia, Math.min(precisaoMaximaPartida, Math.ceil(lugar.accuracy)));
        }
        return pontoDeRegiao(lugar) ? 150 : distanciaMaximaVia;
      });
      const parametros = new URLSearchParams({
        overview: 'full', geometries: 'geojson', alternatives: String(maisCurta || porIluminacao || porZonas),
        radiuses: limitesVia.join(';'),
      });
      if (porIluminacao) parametros.set('annotations', 'nodes,distance');
      const consultarRota = async () => {
        const resposta = await fetch(`https://routing.openstreetmap.de/${modo}/route/v1/driving/${coordenadas}?${parametros}`);
        return { resposta, dados: await resposta.json() };
      };
      let { resposta, dados } = await consultarRota();
      if (dados.code === 'NoSegment') {
        const limitesAlternativos = [origem, chegada].map(lugar => {
          if (pontoDeRegiao(lugar)) return 1000;
          return lugar === partidaLocalizada ? 100 : 120;
        });
        if (limitesAlternativos.some((limite, indice) => limite > limitesVia[indice])) {
          avisar('Ajustando os pontos para encontrar vias acessíveis por perto…');
          limitesVia = limitesVia.map((limite, indice) => Math.max(limite, limitesAlternativos[indice]));
          parametros.set('radiuses', limitesVia.join(';'));
          ({ resposta, dados } = await consultarRota());
        }
        if (dados.code === 'NoSegment') {
          avisar('Não encontramos uma via acessível perto o suficiente. Marque os pontos junto a uma rua e tente novamente.');
          return;
        }
      }
      if (!resposta.ok) throw new Error('Roteamento indisponível.');
      const pontoDistante = dados.waypoints?.findIndex((ponto, indice) => ponto.distance > limitesVia[indice]) ?? -1;
      if (pontoDistante >= 0) {
        avisar(`A via acessível mais próxima está longe de ${pontoDistante === 0 ? 'onde você vai sair' : 'onde você quer chegar'}. Marque a entrada junto à rua e tente novamente.`);
        return;
      }
      const opcoes = dados.routes || [];
      if (!opcoes.length) {
        avisar('Nenhuma rota encontrada para esses pontos.');
        return;
      }
      let trajeto = maisCurta ? opcoes.reduce((menor, item) => item.distance < menor.distance ? item : menor) : opcoes[0];
      if (porIluminacao) {
        avisar('Comparando a iluminação das rotas…');
        const avaliacao = await compararIluminacaoRotas(opcoes);
        trajeto = avaliacao.rota;
        avaliacaoRota.textContent = avaliacao.mensagem;
      } else if (porZonas) {
        avisar('Comparando as zonas com dados históricos disponíveis…');
        const dadosZonas = typeof dadosOcorrenciasCelular === 'undefined' ? undefined : dadosOcorrenciasCelular;
        const avaliacao = avaliarRotasPorZonas(opcoes, dadosZonas);
        trajeto = avaliacao.rota;
        avaliacaoRota.textContent = avaliacao.mensagem;
      }
      desenharRota(trajeto.geometry);
      trajetoAtual = trajeto.geometry.coordinates;
      marcarExtremosRota(origem, chegada, trajeto.geometry);
      iniciarRota.disabled = false;
      atualizarAcoesHabituais();
      const km = (trajeto.distance / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
      const ajuste = dados.waypoints?.some(ponto => ponto.distance > 25)
        ? ` · Via acessível a até ${Math.round(Math.max(...dados.waypoints.map(ponto => ponto.distance)))} m dos pontos; confira início e fim.` : '';
      avisar(`${km} km · cerca de ${Math.max(1, Math.round(trajeto.duration / 60))} min` + ajuste);
    } catch {
      avisar(modoSelecionado === 'publico'
        ? 'Não foi possível consultar o transporte público agora. Tente novamente mais tarde.'
        : 'Não foi possível calcular a rota. Tente novamente.');
    } finally {
      botao.disabled = false;
      transportes.disabled = false;
      filtrosTransporte.disabled = false;
      campoPartida.readOnly = campoDestino.readOnly = false;
      botaoLocalizarPartida.disabled = false;
    }
  });

  const marcadoresApoio = []; // Guarda apenas os pontos da área consultada.
  const estadoApoio = document.getElementById('mapa2-apoio-status'); // Mostra o estado da camada.
  const tiposApoio = [['hospital', 'Hospital'], ['UBS', 'Unidade de saúde'], ['clínica', 'Clínica'], ['delegacia', 'Delegacia']]; // Define os serviços pesquisados no mapa.
  const iconeApoio = new URL('../assets/configuracoes_de_usuario/icones/svg/escudo.svg', urlConversaDoMapa).href; // Reusa o ícone verde já usado pelo Mapa.
  let apoioVisivel = false; // A opção de Camadas controla a consulta e os marcadores.
  let consultaApoio; // Permite cancelar uma busca antiga ao mudar a área.
  let ultimoApoio; // Guarda a área consultada para evitar buscas repetidas.
  let esperaApoio; // Aguarda a câmera parar antes de consultar.

  function limparApoio() { // Remove os pontos da consulta anterior.
    for (const marcador of marcadoresApoio.splice(0)) marcador.remove(); // Remove também os popups associados.
    ultimoApoio = undefined; // Libera a consulta ao mesmo local quando a camada voltar.
  }

  async function carregarApoio() { // Busca pontos de apoio na área visível.
    if (!apoioVisivel || document.hidden) return; // Evita consultar com a camada desligada ou aba oculta.
    if (mapa.getZoom() < 14) { // Mantém as consultas restritas a áreas de bairro.
      limparApoio(); // Remove os pontos fora do nível detalhado.
      estadoApoio.textContent = 'Aproxime o mapa para ver pontos de apoio.'; // Orienta o próximo passo.
      return;
    }
    const limites = mapa.getBounds(); // Lê a região exibida na tela.
    const caixa = [limites.getSouth(), limites.getWest(), limites.getNorth(), limites.getEast()]; // Guarda os limites da área consultada.
    if (caixa[1] < -180 || caixa[3] > 180 || caixa[2] - caixa[0] > .15 || caixa[3] - caixa[1] > .15) { // Evita consultas muito amplas ou que cruzam o meridiano.
      limparApoio(); // Remove pontos da área anterior.
      estadoApoio.textContent = 'Aproxime o mapa para consultar uma área menor.'; // Mantém o aviso separado dos alertas.
      return;
    }
    const chave = caixa.map(valor => valor.toFixed(3)).join(','); // Reaproveita resultados em deslocamentos pequenos.
    if (ultimoApoio?.chave === chave && Date.now() - ultimoApoio.horario < 300000) return; // Preserva o resultado por cinco minutos na mesma área.
    const controlador = new AbortController(); // Associa a consulta ao recorte da tela atual.
    consultaApoio = controlador; // Permite interromper a requisição mais adiante.
    estadoApoio.textContent = 'Buscando pontos de apoio…'; // Informa que os dados estão sendo consultados.
    const limiteTempo = setTimeout(() => controlador.abort(), 12000); // Limita o tempo de espera da camada.
    try {
      const [sul, oeste, norte, leste] = caixa; // Separa os limites para o geocodificador.
      const centro = [(oeste + leste) / 2, (sul + norte) / 2]; // Prioriza serviços no centro da área visível.
      const buscas = await Promise.allSettled(tiposApoio.map(async ([termo, tipo]) => { // Consulta os serviços sem depender de uma única categoria.
        const lugares = await buscarSugestoesNoMapa(termo, centro, { limites: [oeste, sul, leste, norte], limite: 8, tipos: 'poi', signal: controlador.signal }); // Usa a busca de locais já integrada.
        return lugares.map(lugar => ({ ...lugar, tipo })); // Preserva a categoria da consulta.
      }));
      if (consultaApoio !== controlador || !apoioVisivel) return; // Ignora respostas de áreas antigas.
      if (buscas.every(busca => busca.status === 'rejected')) throw new Error('Busca de apoio indisponível'); // Distingue erro de área vazia.
      limparApoio(); // Substitui os pontos da área anterior.
      const exibidos = new Set(); // Evita repetir o mesmo local em categorias diferentes.
      for (const { center, text, place_name, id, tipo } of buscas.flatMap(busca => busca.value || [])) { // Monta os resultados válidos.
        const [lon, lat] = center; // Lê a posição do serviço.
        const nome = text || place_name || tipo; // Usa o nome cadastrado quando disponível.
        const chaveLocal = id || nome + ':' + center.join(','); // Identifica o ponto no resultado.
        if (exibidos.has(chaveLocal) || !Number.isFinite(lat) || !Number.isFinite(lon) || lon < oeste || lon > leste || lat < sul || lat > norte) continue; // Mantém só os serviços dentro do recorte.
        exibidos.add(chaveLocal); // Evita adicionar o mesmo marcador novamente.
        const pin = document.createElement('button'); // Permite abrir o ponto por mouse, toque ou teclado.
        pin.type = 'button'; // Mantém o marcador independente de formulários.
        pin.className = 'mapa2-pin'; // Reusa o desenho dos outros pontos do Mapa.
        pin.dataset.tipo = 'apoio'; // Aplica a cor verde.
        pin.setAttribute('aria-label', nome + ' — ' + tipo); // Anuncia o serviço associado ao ponto.
        const imagem = document.createElement('img'); // Cria o ícone interno.
        imagem.alt = ''; // O botão já identifica o ponto.
        imagem.src = iconeApoio; // Mostra o escudo do mapa.
        pin.append(imagem); // Encaixa o ícone do ponto.
        const detalhes = document.createElement('div'); // Agrupa as informações do popup.
        const titulo = document.createElement('strong'); // Destaca o nome do estabelecimento.
        titulo.textContent = nome; // Renderiza o valor cadastrado como texto.
        const fonte = document.createElement('p'); // Mostra a categoria do ponto de apoio.
        fonte.textContent = tipo; // Mantém o popup compacto.
        detalhes.append(titulo, fonte); // Monta o popup sem HTML externo.
        marcadoresApoio.push(new maplibregl.Marker({ element: pin, anchor: 'bottom' }).setLngLat([lon, lat]) // Alinha a ponta do pin à coordenada.
          .setPopup(new maplibregl.Popup({ maxWidth: '240px' }).setDOMContent(detalhes)).addTo(mapa)); // Abre os dados do local ao tocar no ponto.
      }
      ultimoApoio = { chave, horario: Date.now() }; // Reaproveita somente uma consulta concluída.
      estadoApoio.textContent = marcadoresApoio.length ? 'Fonte: MapTiler · resultados da área visível.' : 'Nenhum ponto de apoio cadastrado nesta área.'; // Mostra fonte ou resultado vazio.
    } catch {
      if (consultaApoio === controlador && apoioVisivel) estadoApoio.textContent = 'Pontos de apoio indisponíveis. Mova o mapa para tentar novamente.'; // Explica a falha sem mexer nas outras camadas.
    } finally {
      clearTimeout(limiteTempo); // Libera o temporizador da requisição.
      if (consultaApoio === controlador) consultaApoio = undefined; // Limpa apenas a requisição atual.
    }
  }

  function agendarApoio() { // Atualiza quando a pessoa muda o recorte do mapa.
    clearTimeout(esperaApoio); // Agrupa movimentos próximos.
    consultaApoio?.abort(); // Cancela a busca fora da área atual.
    consultaApoio = undefined; // Invalida respostas antigas.
    if (apoioVisivel) esperaApoio = setTimeout(carregarApoio, 500); // Dá tempo para a câmera estabilizar.
  }

  // Camadas e compartilhamento: sincroniza os botões com o que aparece no mapa.
  function definirCamada(tipo, visivel) {
    if (!mapa) return;
    const botao = document.querySelector(`[data-acao="camada-${tipo}"]`);
    const opcao = document.querySelector(`[data-camada="${tipo}"]`);
    botao?.setAttribute('aria-pressed', String(visivel));
    if (opcao) opcao.checked = visivel;

    if (tipo === 'rotas') {
      for (const id of ['trajeto-borda', 'trajeto-linha']) {
        if (mapa.getLayer(id)) mapa.setLayoutProperty(id, 'visibility', visivel ? 'visible' : 'none');
      }
    } else if (tipo === 'zonas') {
      document.getElementById('mapa2-ocorrencias').open = visivel;
    } else if (tipo === 'noticias') {
      noticiasLocais?.definirCamada(visivel);
    } else if (tipo === 'apoio') {
      apoioVisivel = visivel; // Sincroniza a camada automática.
      agendarApoio(); // Consulta ou cancela a busca conforme a opção.
      if (!visivel) { limparApoio(); estadoApoio.textContent = ''; } // Limpa o mapa ao desligar.
    } else if (tipo === 'clima') {
      climaMapa?.definirVisivel(visivel);
    } else if (tipo === 'alertas' || tipo === 'transito') {
      alertasLocais?.definirCamada(tipo, visivel);
    }
  }

  let atualizarRelevoOcorrencias; // Atualiza os volumes temáticos depois que a camada estiver pronta.
  let modoVisual3d = true; // O mapa começa com os prédios em volume.

  function aplicarRelevo() { // Aplica o modo ao estilo quando suas camadas estão disponíveis.
    for (const camada of mapa.getStyle()?.layers ?? []) {
      // Preserva as camadas de dados e muda somente os volumes do mapa-base.
      if (camada.type === 'fill-extrusion' && !camada.id.startsWith('mapa2-')) {
        mapa.setLayoutProperty(camada.id, 'visibility', modoVisual3d ? 'visible' : 'none');
      }
    }
  }

  function alternarCamada(botao, acao) {
    if (!mapa) return;
    if (acao === 'modo-2d' || acao === 'modo-3d') {
      const comRelevo = acao === 'modo-3d'; // Seleciona o estilo 2D ou 3D.
      const inclinar = modoVisual3d === comRelevo ? mapa.getPitch() < 15 : comRelevo; // Repete o botão para alternar o ângulo.
      modoVisual3d = comRelevo;
      aplicarRelevo();
      atualizarRelevoOcorrencias?.();
      mapa.easeTo({ pitch: inclinar ? 60 : 0 });
      document.querySelectorAll('[data-acao="modo-2d"], [data-acao="modo-3d"]').forEach(opcao => {
        opcao.setAttribute('aria-pressed', String(opcao.dataset.acao === acao)); // O destaque acompanha o relevo.
      });
      return;
    }
    const tipo = acao.slice('camada-'.length);
    definirCamada(tipo, botao.getAttribute('aria-pressed') !== 'true');
  }

  async function compartilharMapa() {
    const url = location.href.split('#')[0];
    try {
      if (navigator.share) await navigator.share({ title: 'Mapa | Conexão Segura', url });
      else {
        await navigator.clipboard.writeText(url);
        avisar('Link do mapa copiado.');
      }
    } catch (erro) {
      if (erro.name !== 'AbortError') mostrarDialogo('Compartilhar mapa', url);
    }
  }

  // Localização, rota habitual e simulação de acompanhamento.
  function raioEmGraus({ latitude, accuracy }) {
    const raioLat = accuracy / 111320;
    const raioLng = raioLat / Math.max(0.01, Math.cos(latitude * Math.PI / 180));
    return { raioLat, raioLng };
  }

  function mensagemPrecisaoLocalizacao(coords) {
    const margem = Math.round(coords.accuracy);
    return coords.accuracy > precisaoMaximaNavegacao
      ? `Localização aproximada (±${margem} m). Confira as permissões de localização ou marque seu ponto no mapa.`
      : `Localização atualizada; margem de erro de cerca de ${margem} m.`;
  }

  function enquadrarLocalizacao(coords) {
    const duracao = entradaLocalizacaoPendente ? 3000 : 900;
    // Uma estimativa grosseira ainda não conclui a aproximação à posição da pessoa.
    if (coords.accuracy <= precisaoMaximaNavegacao) entradaLocalizacaoPendente = false;
    const ponto = [coords.longitude, coords.latitude];
    if (coords.accuracy > precisaoMaximaNavegacao) {
      const { raioLat, raioLng } = raioEmGraus(coords);
      mapa.fitBounds([
        [coords.longitude - raioLng, Math.max(-85, coords.latitude - raioLat)],
        [coords.longitude + raioLng, Math.min(85, coords.latitude + raioLat)],
      ], { padding: 60, maxZoom: 17, pitch: 0, bearing: 0, duration: duracao, essential: false });
    } else {
      mapa.flyTo({ center: ponto, zoom: 18, duration: duracao, curve: 1.25, essential: false });
    }
  }

  function desenharPrecisao(coords) {
    const { latitude, longitude } = coords;
    const { raioLat, raioLng } = raioEmGraus(coords);
    const anel = Array.from({ length: 65 }, (_, indice) => {
      const angulo = indice * Math.PI / 32;
      return [longitude + Math.cos(angulo) * raioLng, latitude + Math.sin(angulo) * raioLat];
    });
    anel[64] = anel[0];
    const dados = { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [anel] } };
    const fonte = mapa.getSource('precisao-usuario');
    if (fonte) {
      fonte.setData(dados);
    } else {
      mapa.addSource('precisao-usuario', { type: 'geojson', data: dados });
      mapa.addLayer({
        id: 'precisao-usuario', type: 'fill', source: 'precisao-usuario',
        paint: { 'fill-color': '#3187ff', 'fill-opacity': 0.25, 'fill-outline-color': '#71b0ff' },
      });
    }
  }

  function atualizarPosicao(coords) {
    ultimaPosicao = coords;
    ultimaPosicaoEm = Date.now();
    posicaoProximas = coords; // Usa a localização já autorizada pelo mapa.
    acompanharProximas(); // Continua acompanhando depois da primeira leitura.
    void atualizarProximas(); // Atualiza a lista quando a posição mudar.
    const ponto = [coords.longitude, coords.latitude];
    if (!marcadorUsuario) {
      const marcador = document.createElement('span');
      marcador.className = 'mapa2-posicao-usuario';
      marcador.setAttribute('role', 'img');
      marcador.setAttribute('aria-label', 'Sua localização aproximada');
      marcadorUsuario = new maplibregl.Marker({ element: marcador, rotationAlignment: 'map' });
    }
    marcadorUsuario.setLngLat(ponto);
    // Uma estimativa de bairro/cidade aparece apenas como área, sem ponto azul de GPS.
    if (!pontoManual && coords.accuracy <= precisaoMaximaNavegacao) marcadorUsuario.addTo(mapa);
    else marcadorUsuario.remove();
    if (pronto && !pontoManual) {
      desenharPrecisao(coords);
      mapa.setLayoutProperty('precisao-usuario', 'visibility', 'visible');
    }
    return ponto;
  }

  function liberarPosicaoManual(preservarPartida = false) {
    if (!preservarPartida && pontoManual && partidaLocalizada === pontoManual) {
      campoPartida.value = '';
      partidaLocalizada = undefined;
      enderecosConfirmados = undefined;
      limparResultadoRota();
    }
    pontoManual = undefined;
    marcadorManual?.remove();
    voltarGps.hidden = true;
    posicaoProximas = ultimaPosicao;
    if (pronto && mapa.getLayer('precisao-usuario')) {
      mapa.setLayoutProperty('precisao-usuario', 'visibility', 'visible');
    }
  }

  function definirPosicaoManual(local) {
    if (!mapa) return;
    if (acompanhamento !== undefined || simulacao) {
      avisar('Encerre o acompanhamento da rota antes de corrigir sua posição.');
      return;
    }
    cancelarBuscaLocalizacao?.();
    if (campoParaMarcar === 'localizacao') cancelarMarcacao();
    marcadorBusca?.remove();
    usarPontoBusca.hidden = true;
    pontoManual = { ...local, center: [...local.center], place_name: 'Posição informada no mapa', manual: true };
    marcadorUsuario?.remove();
    if (pronto && mapa.getLayer('precisao-usuario')) mapa.setLayoutProperty('precisao-usuario', 'visibility', 'none');
    if (!marcadorManual) {
      const elemento = document.createElement('span');
      elemento.className = 'mapa2-posicao-usuario mapa2-posicao-manual';
      elemento.setAttribute('role', 'img');
      elemento.setAttribute('aria-label', 'Posição informada manualmente; não é uma leitura do GPS');
      marcadorManual = new maplibregl.Marker({ element: elemento });
    }
    marcadorManual.setLngLat(local.center).addTo(mapa);
    posicaoProximas = { longitude: local.center[0], latitude: local.center[1] };
    void atualizarProximas(true);
    partidaLocalizada = pontoManual;
    campoPartida.value = pontoManual.place_name;
    enderecosConfirmados = undefined;
    limparResultadoRota();
    voltarGps.hidden = false;
    mapa.flyTo({ center: local.center, zoom: 18 });
    const mensagem = 'Posição informada manualmente e usada como partida. Para acompanhar o deslocamento, volte à localização automática.';
    document.getElementById('mapa2-localizacao-status').textContent = mensagem;
    avisar(mensagem);
  }

  function corrigirPosicaoNoMapa() {
    if (!mapa) return;
    if (acompanhamento !== undefined || simulacao) {
      avisar('Encerre o acompanhamento da rota antes de corrigir sua posição.');
      return;
    }
    cancelarBuscaLocalizacao?.();
    noticiasLocais?.cancelarSelecao();
    alertasLocais?.cancelarSelecao();
    campoParaMarcar = 'localizacao';
    mostrarCamposRota(false);
    mapa.easeTo({ pitch: 0, bearing: 0 });
    mapa.getCanvas().style.cursor = 'crosshair';
    avisar('Clique na entrada correta da sua casa ou no seu ponto atual. Use a busca para encontrar a rua ou cole as coordenadas do Google Maps. Esc cancela.');
  }

  function atualizarAcoesHabituais() {
    salvarHabitual.disabled = !trajetoAtual || usandoHabitual || Boolean(simulacao);
    carregarHabitual.disabled = !rotaHabitual || Boolean(simulacao);
    controlesSimulacao.hidden = !trajetoAtual && !rotaHabitual;
    simularHabitual.textContent = simulacao ? 'Encerrar simulação' : 'Simular trajeto';
  }
  atualizarAcoesHabituais();

  // O aviso é enviado somente após a detecção de desvio da rota habitual.
  async function enviarAvisoAoContato(modo) {
    if (!emailEmergencia) {
      estadoEnvio.textContent = 'Cadastre o e-mail do contato pelo botão Contato na barra lateral.';
      return;
    }
    const config = document.querySelector('meta[name="conexao-emailjs"]').dataset;
    const modelo = modo === 'demo' ? config.modeloTeste : config.modeloAviso;
    if (!config.servico || !config.chavePublica || !modelo) {
      estadoEnvio.textContent = 'Envio automático ainda não configurado pela equipe do Conexão Segura.';
      return;
    }

    const envio = {};
    envioDesvio = envio;
    estadoEnvio.textContent = 'Enviando aviso por e-mail…';
    let mensagem;
    try {
      const resposta = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: config.servico,
          template_id: modelo,
          user_id: config.chavePublica,
          template_params: { to_email: emailEmergencia, reply_to: emailUsuario },
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (resposta.ok) mensagem = 'Aviso aceito pelo serviço de e-mail.';
      else if (resposta.status === 429) mensagem = 'O serviço limitou o envio. Aguarde antes de simular novamente.';
      else mensagem = 'O serviço de e-mail recusou o aviso. A equipe pode verificar a configuração do envio.';
    } catch {
      mensagem = 'Não foi possível conectar ao serviço de e-mail.';
    }
    if (envioDesvio === envio) estadoEnvio.textContent = mensagem;
  }

  document.getElementById('mapa2-fechar-contato').addEventListener('click', () => dialogoContato.close());
  document.getElementById('mapa2-contato-form').addEventListener('submit', evento => {
    evento.preventDefault();
    const proprio = campoEmailUsuario.value.trim().toLowerCase();
    if (proprio && (!campoEmailUsuario.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(proprio))) {
      estadoContato.textContent = 'Informe seu e-mail no formato nome@exemplo.com.';
      campoEmailUsuario.focus();
      return;
    }
    const email = campoEmail.value.trim().toLowerCase();
    if (email && (!campoEmail.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      estadoContato.textContent = 'Informe um e-mail válido para o contato de emergência.';
      campoEmail.focus();
      return;
    }
    try {
      if (email) localStorage.setItem(chaveEmail, email);
      else localStorage.removeItem(chaveEmail);
      if (proprio) localStorage.setItem(chaveEmailUsuario, proprio);
      else localStorage.removeItem(chaveEmailUsuario);
    } catch {
      estadoContato.textContent = 'Não foi possível salvar o contato neste navegador.';
      return;
    }
    emailEmergencia = campoEmail.value = email;
    emailUsuario = campoEmailUsuario.value = proprio;

    estadoContato.textContent = email ? 'Contato salvo para receber os avisos por e-mail.' : 'Contato removido.';
  });

  salvarHabitual.addEventListener('click', () => {
    if (!trajetoAtual) return;
    try {
      localStorage.setItem(chaveHabitual, JSON.stringify(trajetoAtual));
    } catch {
      estadoHabitual.textContent = 'Não foi possível salvar a rota neste navegador.';
      return;
    }
    rotaHabitual = trajetoAtual;
    usandoHabitual = true;
    estadoHabitual.textContent = 'Rota habitual salva. Você já pode simular o trajeto.';
    atualizarAcoesHabituais();
  });

  // A rota habitual fica no navegador; a simulação percorre os pontos da geometria.
  function abrirRotaHabitual() {
    limparResultadoRota();
    desenharRota({ type: 'LineString', coordinates: rotaHabitual });
    trajetoAtual = rotaHabitual;
    usandoHabitual = true;
    iniciarRota.disabled = false;
    atualizarAcoesHabituais();
    avisar('Rota habitual carregada.');
  }
  carregarHabitual.addEventListener('click', () => {
    if (pronto && rotaHabitual) abrirRotaHabitual();
    else estadoHabitual.textContent = 'Aguarde o mapa carregar.';
  });

  function distanciaEntrePontos(a, b) {
    const radianos = Math.PI / 180;
    const deltaLatitude = (b[1] - a[1]) * radianos;
    const deltaLongitude = (b[0] - a[0]) * radianos;
    const latitudeA = a[1] * radianos;
    const latitudeB = b[1] * radianos;
    const senoLatitude = Math.sin(deltaLatitude / 2);
    const senoLongitude = Math.sin(deltaLongitude / 2);
    const haversine = Math.min(1, Math.max(0,
      senoLatitude ** 2 + Math.cos(latitudeA) * Math.cos(latitudeB) * senoLongitude ** 2));
    return 6371000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  }

  function prepararRotaSimulada(linha) {
    const segmentos = [];
    let distanciaTotal = 0;
    for (let indice = 1; indice < linha.length; indice++) {
      const inicio = linha[indice - 1];
      const fim = linha[indice];
      const distancia = distanciaEntrePontos(inicio, fim);
      if (distancia < 0.01) continue;
      distanciaTotal += distancia;
      segmentos.push({ inicio, fim, distancia, acumulada: distanciaTotal });
    }
    return distanciaTotal > 0 ? { segmentos, distanciaTotal } : undefined;
  }

  function pontoNaRotaSimulada(percurso, progresso) {
    const distanciaAlvo = percurso.distanciaTotal * progresso;
    const segmento = percurso.segmentos.find(item => item.acumulada >= distanciaAlvo)
      || percurso.segmentos[percurso.segmentos.length - 1];
    const distanciaAntes = segmento.acumulada - segmento.distancia;
    const fracao = Math.max(0, Math.min(1, (distanciaAlvo - distanciaAntes) / segmento.distancia));
    return coordenadaSimulada(segmento.inicio.map((valor, indice) =>
      valor + (segmento.fim[indice] - valor) * fracao));
  }

  function coordenadaSimulada([longitude, latitude]) {
    return { longitude, latitude, accuracy: 8, heading: null, speed: null };
  }

  function informarFalhaSimulacao(mensagem) {
    estadoHabitual.textContent = mensagem;
    avisar(mensagem);
  }

  function fecharAvisoDesvio() {
    envioDesvio = undefined;
    estadoEnvio.textContent = '';
    avisoDesvio.hidden = true;

  }
  document.getElementById('mapa2-fechar-desvio').addEventListener('click', fecharAvisoDesvio);
  document.getElementById('mapa2-ver-trajeto-habitual').addEventListener('click', () => {
    if (trajetoAtual) desenharRota({ type: 'LineString', coordinates: trajetoAtual });
  });

  function acompanharDesvio(coords, distancia, instante) {
    const fora = distancia - coords.accuracy > 40;
    if (!fora) {
      desdeDesvio = ultimaAmostraDesvio = undefined;
      if (distancia <= 30) desvioConfirmado = false;
      return;
    }
    if (desdeDesvio === undefined || instante - ultimaAmostraDesvio > 15000) desdeDesvio = instante;
    ultimaAmostraDesvio = instante;
    if (desvioConfirmado || instante - desdeDesvio < 10000) return;
    desvioConfirmado = true;

    mensagemDesvio.textContent = 'Você saiu da sua rota habitual.';

    avisoDesvio.hidden = false;
    enviarAvisoAoContato('gps');
  }

  simularHabitual.addEventListener('click', () => {
    if (simulacao) {
      pararAcompanhamento();
      avisar('Simulação encerrada.');
      return;
    }
    if (!pronto || (!trajetoAtual && !rotaHabitual)) {
      avisar('Aguarde o mapa carregar e trace uma rota.');
      return;
    }
    if (trajetoAtual) pararAcompanhamento();
    else abrirRotaHabitual();
    const linha = trajetoAtual;
    const coordenadasValidas = Array.isArray(linha) && linha.length >= 2 &&
      linha.every(ponto => Array.isArray(ponto) && ponto.length === 2 &&
        Number.isFinite(ponto[0]) && Math.abs(ponto[0]) <= 180 &&
        Number.isFinite(ponto[1]) && Math.abs(ponto[1]) <= 90);
    if (!coordenadasValidas) {
      informarFalhaSimulacao('Este trajeto não tem coordenadas suficientes para iniciar a simulação.');
      return;
    }
    const percurso = prepararRotaSimulada(linha);
    if (!percurso) {
      informarFalhaSimulacao('Este trajeto não tem distância suficiente para iniciar a simulação.');
      return;
    }
    const posicaoAnterior = ultimaPosicao;
    const cameraAnterior = {
      center: mapa.getCenter().toArray(),
      zoom: mapa.getZoom(),
      pitch: mapa.getPitch(),
      bearing: mapa.getBearing(),
    };
    const inicio = performance.now();
    const duracao = Math.max(30000, Math.min(180000, 30000 + percurso.distanciaTotal * 4));
    simulacao = { posicaoAnterior, cameraAnterior, ultimaMensagem: inicio - 1000, timer: setInterval(() => {
      const instante = performance.now();
      const fatorVelocidade = Number(velocidadeSimulacao.value) || 1;
      const progresso = Math.min(1, ((instante - inicio) * fatorVelocidade) / duracao);
      atualizarNavegacao(
        pontoNaRotaSimulada(percurso, progresso),
        instante,
        true,
        percurso.distanciaTotal * (1 - progresso),
      );
      if (progresso >= 1) {
        pararAcompanhamento({ restaurarPosicao: false, restaurarCamera: false });
        avisar('Simulação concluída · destino alcançado.');
      }
    }, 250) };
    painelHabitual.open = false;
    mostrarCamposRota(false);
    atualizarAcoesHabituais();
    iniciarRota.textContent = 'Encerrar simulação';
    atualizarNavegacao(pontoNaRotaSimulada(percurso, 0), inicio, true, percurso.distanciaTotal);
  });

  function pararAcompanhamento({ manterAviso = false, restaurarPosicao = true, restaurarCamera = true } = {}) {
    if (simulacao) {
      clearInterval(simulacao.timer);
      const { posicaoAnterior: anterior, cameraAnterior } = simulacao;
      simulacao = undefined;
      if (restaurarPosicao) {
        if (anterior) atualizarPosicao(anterior);
        else {
          ultimaPosicao = undefined;
          marcadorUsuario?.remove();
          mapa?.getSource('precisao-usuario')?.setData({ type: 'FeatureCollection', features: [] });
        }
      }
      if (restaurarCamera && cameraAnterior) mapa?.easeTo({ ...cameraAnterior, duration: 450 });
    }
    desdeDesvio = ultimaAmostraDesvio = undefined;
    desvioConfirmado = false;
    if (!manterAviso) fecharAvisoDesvio();
    atualizarAcoesHabituais();
    if (acompanhamento !== undefined) navigator.geolocation.clearWatch(acompanhamento);
    acompanhamento = undefined;
    marcadorUsuario?.getElement().classList.remove('mapa2-posicao-navegacao');
    marcadorUsuario?.getElement().setAttribute('aria-label', 'Sua localização aproximada');
    marcadorUsuario?.setRotation(0);
    iniciarRota.textContent = 'Iniciar rota';
    seguirDirecao = true;
    posicionouCamera = false;
  }

  function progressoNaRota(coords, linha) {
    const metrosLng = 111320 * Math.cos(coords.latitude * Math.PI / 180);
    const relativo = ([lng, lat]) => [(lng - coords.longitude) * metrosLng, (lat - coords.latitude) * 111320];
    let menorDesvio = Infinity;
    let direcaoTrajeto;
    let restante = 0;
    let acumulado = 0;
    for (let i = linha.length - 1; i > 0; i--) {
      const [x, y] = relativo(linha[i - 1]);
      const [fimX, fimY] = relativo(linha[i]);
      const dx = fimX - x;
      const dy = fimY - y;
      const tamanho = Math.hypot(dx, dy);
      if (!tamanho) continue;
      const t = Math.max(0, Math.min(1, -(x * dx + y * dy) / tamanho ** 2));
      const desvio = Math.hypot(x + t * dx, y + t * dy);
      if (desvio < menorDesvio) {
        menorDesvio = desvio;
        direcaoTrajeto = Math.atan2(dx, dy) * 180 / Math.PI;
        restante = acumulado + tamanho * (1 - t);
      }
      acumulado += tamanho;
    }
    return { menorDesvio, restante, direcaoTrajeto };
  }

  function formatarDistancia(metros) {
    return metros < 1000
      ? `${Math.round(metros / 10) * 10} m`
      : `${(metros / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;
  }

  iniciarRota.addEventListener('click', () => {
    if (simulacao) {
      pararAcompanhamento();
      avisar('Simulação encerrada.');
      return;
    }
    if (acompanhamento !== undefined) {
      pararAcompanhamento();
      avisar('Acompanhamento encerrado.');
      return;
    }
    if (!trajetoAtual) return;
    if (!window.isSecureContext || !navigator.geolocation) {
      avisar('Abra o mapa pelo Live Server ou por HTTPS para acompanhar sua rota.');
      return;
    }
    liberarPosicaoManual(true);
    mostrarCamposRota(false);
    avisar('Aguardando a localização para acompanhar a rota…');
    iniciarRota.textContent = 'Encerrar rota';
    acompanhamento = navigator.geolocation.watchPosition(({ coords }) => {
      if (trajetoAtual && acompanhamento !== undefined) atualizarNavegacao(coords, performance.now());
    }, erro => {
      pararAcompanhamento();
      avisar(erro.code === 1 ? 'Permita a localização para iniciar o acompanhamento.' : 'Não foi possível acompanhar sua localização. Tente novamente.');
    }, opcoesLocalizacao);
  });
  function atualizarNavegacao(coords, instante, demo = false, restanteSimulado) {
    const ponto = atualizarPosicao(coords);
    if (coords.accuracy > precisaoMaximaNavegacao) {
      desdeDesvio = ultimaAmostraDesvio = undefined;
      marcadorUsuario.getElement().classList.remove('mapa2-posicao-navegacao');
      marcadorUsuario.getElement().setAttribute('aria-label', 'Sua localização aproximada');
      marcadorUsuario.setRotation(0);
      if (!posicionouCamera) {
        posicionouCamera = true;
        enquadrarLocalizacao(coords);
      }
      avisar(`Rota iniciada · localização aproximada (±${Math.round(coords.accuracy)} m). A seta aparece com uma leitura mais precisa.`);
      return;
    }
    const { menorDesvio, restante: distanciaCalculada, direcaoTrajeto } = progressoNaRota(coords, trajetoAtual);
    const restante = demo && Number.isFinite(restanteSimulado) ? restanteSimulado : distanciaCalculada;
    const foraDoTrajeto = menorDesvio > Math.max(35, coords.accuracy * 2);
    const direcaoGps = Number.isFinite(coords.heading) && (coords.speed === null || coords.speed > 0.5)
      ? coords.heading : undefined;
    const direcao = direcaoGps ?? (foraDoTrajeto ? mapa.getBearing() : direcaoTrajeto) ?? mapa.getBearing();
    const indicador = marcadorUsuario.getElement();
    indicador.classList.add('mapa2-posicao-navegacao');
    indicador.setAttribute('aria-label', 'Sua posição durante a navegação');
    marcadorUsuario.setRotation(direcao);
    posicionouCamera = true;
    mapa.easeTo({ center: ponto, zoom: Math.max(17, mapa.getZoom()), ...(seguirDirecao ? { bearing: direcao } : {}), duration: demo ? 220 : 650 });
    if (usandoHabitual && !demo) acompanharDesvio(coords, menorDesvio, instante);
    if (demo) {
      if (instante - simulacao.ultimaMensagem >= 1000) {
        simulacao.ultimaMensagem = instante;
        avisar(`Simulação do trajeto · ${formatarDistancia(restante)} restantes.`);
      }
      return;
    }
    if (foraDoTrajeto) {
      avisar('Você parece estar fora do trajeto. Confira o mapa.');
    } else if (restante <= Math.max(20, coords.accuracy) && menorDesvio <= Math.max(20, coords.accuracy)) {
      pararAcompanhamento();
      avisar('Você está perto do destino.');
    } else {
      avisar(`Rota em andamento · cerca de ${formatarDistancia(restante)} restantes.`);
    }
  }
  window.addEventListener('pagehide', () => pararAcompanhamento());

  // Interações de mapa: seleção manual de pontos e localização do usuário.
  function marcarNoMapa(campo) {
    if (!mapa || campo.readOnly) return;
    noticiasLocais?.cancelarSelecao();
    alertasLocais?.cancelarSelecao();
    campoParaMarcar = campo;
    mostrarCamposRota(false);
    mapa.getCanvas().style.cursor = 'crosshair';
    avisar(`Toque no mapa para marcar ${campo === campoPartida ? 'a partida' : 'o destino'}.`);
  }

  function cancelarMarcacao() {
    campoParaMarcar = undefined;
    mapa.getCanvas().style.cursor = '';
    mostrarCamposRota(true);
  }

  noticiasLocais = mapa ? configurarNoticiasLocais(mapa, avisar, () => definirCamada('noticias', true)) : null;
  climaMapa = mapa ? configurarClimaMapa(mapa) : null;
  if (document.querySelector('[data-camada="clima"]').checked) {
    definirCamada('clima', true);
  }
  atualizarFeedAlertas();
  atualizarFeedNoticias();
  selecionarAba('alertas');
  noticiasAtualizar.addEventListener('click', () => carregarNoticias(true));
  document.querySelectorAll('[data-camada]').forEach(opcao => {
    opcao.addEventListener('change', () => definirCamada(opcao.dataset.camada, opcao.checked));
  });
  if (mapa && estadoApoio) { // Inicializa a camada nas páginas que têm o controle.
    mapa.on('moveend', agendarApoio); // Consulta depois que a câmera para.
    document.addEventListener('visibilitychange', agendarApoio); // Atualiza ao voltar para a aba.
    definirCamada('apoio', document.querySelector('[data-camada="apoio"]').checked); // Respeita o estado inicial da opção.
  }
  mapa?.on('click', ({ lngLat }) => {
    if (alertasLocais?.selecionar(lngLat)) return;
    if (noticiasLocais?.selecionar(lngLat)) return;
    if (!campoParaMarcar) return;
    if (campoParaMarcar === 'localizacao') {
      cancelarMarcacao();
      definirPosicaoManual({ center: lngLat.toArray() });
      return;
    }
    const campo = campoParaMarcar;
    const local = { center: lngLat.toArray(), place_name: campo === campoPartida ? 'Partida marcada no mapa' : 'Destino marcado no mapa' };
    campo.value = local.place_name;
    if (campo === campoPartida) partidaLocalizada = local;
    else destinoMarcado = local;
    enderecosConfirmados = undefined;
    limparResultadoRota();
    cancelarMarcacao();
    campo.focus();
    avisar(local.place_name + '.');
  });
  document.addEventListener('keydown', evento => {
    if (evento.key === 'Escape' && alertasLocais?.cancelarSelecao()) {
      avisar('Criação do alerta cancelada.');
      return;
    }
    if (evento.key === 'Escape' && noticiasLocais?.voltarDaSelecao()) {
      evento.preventDefault(); // Mantém o formulário aberto ao voltar do mapa.
      return;
    }
    if (evento.key === 'Escape' && campoParaMarcar) {
      cancelarMarcacao();
      avisar('Marcação cancelada.');
    }
  });

  document.querySelectorAll('.mapa2-abas [role="tab"]').forEach((botao, indice, botoes) => {
    botao.addEventListener('click', () => selecionarAba(botao === abaNoticias ? 'noticias' : 'alertas'));
    botao.addEventListener('keydown', evento => {
      const proximo = evento.key === 'ArrowRight' ? (indice + 1) % botoes.length
        : evento.key === 'ArrowLeft' ? (indice + botoes.length - 1) % botoes.length
          : evento.key === 'Home' ? 0 : evento.key === 'End' ? botoes.length - 1 : -1;
      if (proximo < 0) return;
      evento.preventDefault();
      botoes[proximo].focus();
      selecionarAba(botoes[proximo] === abaNoticias ? 'noticias' : 'alertas');
    });
  });
  feedAlertas.addEventListener('click', evento => {
    const botao = evento.target.closest('[data-alerta-local]');
    if (botao) {
      definirCamada(botao.dataset.tipo === 'transito' ? 'transito' : 'alertas', true);
      alertasLocais?.abrir(botao.dataset.alertaLocal);
      return;
    }
  });
  feedNoticiasLocais.addEventListener('click', evento => {
    const botao = evento.target.closest('[data-noticia-local]');
    if (botao) {
      definirCamada('noticias', true);
      noticiasLocais?.abrir(Number(botao.dataset.noticiaLocal));
    }
  });
  document.addEventListener('mapa:alerta-adicionado', () => {
    atualizarFeedAlertas();
    if (!feedAlertas.hidden) selecionarAba('alertas');
  });
  document.addEventListener('mapa:noticia-adicionada', () => {
    void atualizarProximas(true); // Inclui novas publicações próximas ao atualizar o mapa.
    atualizarFeedNoticias();
    if (!feedNoticias.hidden) selecionarAba('noticias');
  });

  // Geolocalização: aguarda uma leitura precisa sem encerrar após a primeira estimativa.
  function localizarUsuario(usarComoPartida = false) {
    const estadoLocalizacao = document.getElementById('mapa2-localizacao-status');
    const informar = texto => {
      estadoLocalizacao.textContent = texto;
      avisar(texto);
    };
    if (!mapa) { informar('O mapa interativo está indisponível.'); return; }
    if (localizando) { informar('Já estamos obtendo sua localização. Aguarde e tente novamente.'); return; }
    if (!window.isSecureContext || !navigator.geolocation) {
      informar('Para usar sua localização, abra o mapa em localhost ou HTTPS e permita o acesso no navegador.');
      return;
    }
    if (usarComoPartida && partidaLocalizada?.place_name?.startsWith('Minha localização')) {
      campoPartida.value = '';
      partidaLocalizada = undefined;
      enderecosConfirmados = undefined;
      limparResultadoRota();
    }
    if (campoParaMarcar === 'localizacao') cancelarMarcacao();
    liberarPosicaoManual();
    localizando = true;
    estadoLocalizacao.textContent = '';
    const partidaAnterior = campoPartida.value;
    if (usarComoPartida) botaoLocalizarPartida.disabled = true;
    avisar('Obtendo sua localização…');
    let melhorLeitura;
    let temporizador;
    let observador;
    let partidaGPSAplicada = false;
    let leituraEnquadrada;

    function aplicarPartida(coords) {
      const campoAindaControlado = campoPartida.value === partidaAnterior ||
        (partidaLocalizada && campoPartida.value === 'Minha localização');
      if (!usarComoPartida || !campoAindaControlado || coords.accuracy > precisaoMaximaPartida) return false;
      const margem = Math.round(coords.accuracy);
      campoPartida.value = 'Minha localização';
      partidaLocalizada = {
        center: [coords.longitude, coords.latitude],
        accuracy: coords.accuracy,
        place_name: `Minha localização (precisão aproximada de ${margem} m)`,
      };
      if (!partidaGPSAplicada) {
        enderecosConfirmados = undefined;
        limparResultadoRota();
        partidaGPSAplicada = true;
      }
      return true;
    }

    function encerrarBusca() {
      if (observador !== undefined) navigator.geolocation.clearWatch(observador);
      clearTimeout(temporizador);
      window.removeEventListener('pagehide', encerrarBusca);
      localizando = false;
      cancelarBuscaLocalizacao = undefined;
      botaoLocalizarPartida.disabled = false;
    }

    function concluirBusca() {
      encerrarBusca();
      const coords = melhorLeitura;
      if (!coords) {
        informar('O navegador não retornou uma localização. Confira as permissões e tente novamente.');
        return;
      }
      let mensagem = mensagemPrecisaoLocalizacao(coords);
      if (aplicarPartida(coords)) {
        mensagem = `Partida definida pela localização atual (margem de erro de cerca de ${Math.round(coords.accuracy)} m). Confira antes de traçar a rota.`;
      } else if (usarComoPartida && campoPartida.value === partidaAnterior) {
        mensagem = `A localização ainda está imprecisa (±${Math.round(coords.accuracy)} m). Marque a saída no mapa ou tente localizar novamente.`;
      } else if (usarComoPartida) {
        mensagem = 'O mapa foi centralizado, mas o campo de partida mudou durante a busca e foi mantido.';
      }
      if (coords !== leituraEnquadrada) enquadrarLocalizacao(coords);
      informar(mensagem);
    }

    cancelarBuscaLocalizacao = encerrarBusca;

    // Mantém a janela completa de busca, mesmo quando a primeira posição é muito imprecisa.
    temporizador = setTimeout(concluirBusca, 22000);
    window.addEventListener('pagehide', encerrarBusca, { once: true });
    try {
      observador = navigator.geolocation.watchPosition(({ coords }) => {
        if (!localizando) return;
        if (melhorLeitura && coords.accuracy > melhorLeitura.accuracy) return;
        melhorLeitura = coords;
        atualizarPosicao(coords);
        const partidaDefinida = aplicarPartida(coords);
        if (coords.accuracy <= 20) {
          concluirBusca();
        } else {
          enquadrarLocalizacao(coords);
          leituraEnquadrada = coords;
          if (partidaDefinida) informar(`Partida definida com margem de erro de cerca de ${Math.round(coords.accuracy)} m. Buscando uma leitura melhor…`);
          else informar(`Localização aproximada (±${Math.round(coords.accuracy)} m). Buscando uma leitura melhor…`);
        }
      }, erro => {
        if (melhorLeitura && erro.code !== 1) {
          concluirBusca();
          return;
        }
        encerrarBusca();
        informar(erro.code === 1
          ? 'Acesso à localização negado. Permita a localização nas configurações do site e tente novamente.'
          : erro.code === 3
            ? 'A localização demorou demais. Verifique o sinal do GPS/Wi-Fi e tente novamente.'
            : 'O dispositivo não conseguiu determinar sua localização. Ative os serviços de localização e tente novamente.');
      }, opcoesLocalizacao);
    } catch (erro) {
      encerrarBusca();
      console.error('Erro ao iniciar a localização do mapa:', erro);
      informar('O navegador bloqueou o acesso à localização. Use localhost ou HTTPS e confira as permissões do site.');
    }
  }

  // Preferências, menu lateral e regiões salvas neste navegador.
  function abrirPrivacidade() {
    if (document.cookie.split(';').some(cookie => cookie.trim() === 'conexao_mapa_preferencias=sim')) {
      privacidade.querySelector('[value="permitidos"]').checked = true;
    }
    privacidade.returnValue = '';
    privacidade.showModal();
  }

  privacidade.addEventListener('close', () => {
    const escolha = privacidade.returnValue;
    if (!escolha) return;
    const permitidos = privacidade.querySelector('[value="permitidos"]').checked;
    document.cookie = 'conexao_mapa_preferencias=' + (permitidos ? 'sim; Max-Age=15552000' : '; Max-Age=0')
      + '; SameSite=Lax; Path=/' + (location.protocol === 'https:' ? '; Secure' : '');
    try {
      sessionStorage.setItem('conexao-mapa:opcao-localizacao', escolha);
    } catch {
      // O mapa continua disponível quando o navegador bloqueia o armazenamento.
    }
    if (escolha === 'localizar') localizarUsuario();
  });

  let escolhaNestaSessao;
  try {
    escolhaNestaSessao = sessionStorage.getItem('conexao-mapa:opcao-localizacao');
  } catch {
    // Sem armazenamento, a escolha será solicitada ao abrir a página.
  }
  async function iniciarLocalizacaoAoAbrir() {
    // Um link de notícia tem prioridade sobre a centralização automática por GPS.
    // O botão Localizar continua disponível para uma escolha explícita da pessoa.
    const publicacaoInicial = new URLSearchParams(window.location.search).get('publicacao');
    if (publicacaoInicial && /^[a-f0-9-]{36}$/i.test(publicacaoInicial)) return;
    // A permissão pertence ao navegador e continua válida em uma nova sessão/aba.
    // Não depende de cookies de preferências nem guarda coordenadas do usuário.
    if (navigator.permissions) {
      try {
        const permissao = await navigator.permissions.query({ name: 'geolocation' });
        // A pessoa pode ter escolhido a busca ou a correção enquanto consultávamos a permissão.
        if (pontoManual || campoParaMarcar || ultimoResultadoBusca || campoBusca.value.trim() || localizando) return;
        if (permissao.state === 'granted') {
          localizarUsuario();
          return;
        }
        if (permissao.state === 'denied') {
          avisar('A localização está bloqueada. Permita o acesso no navegador ou use a busca para encontrar seu ponto.');
          return;
        }
      } catch {
        // Navegadores sem consulta de permissões mantêm o fluxo de consentimento.
      }
    }
    if (escolhaNestaSessao === 'localizar') localizarUsuario();
    else if (!escolhaNestaSessao) abrirPrivacidade();
  }
  void iniciarLocalizacaoAoAbrir();

  function mostrarSidebar(aberta) {
    sidebar.hidden = !aberta;
    document.body.classList.toggle('mapa2-sidebar-recolhida', !aberta);
    menuToggle.setAttribute('aria-expanded', String(aberta));
    if (!aberta && sidebar.contains(document.activeElement)) menuToggle.focus();
  }

  function mostrarCamposRota(abertos) {
    if (abertos) rota.hidden = false;
    if (abertos) {
      document.getElementById('mapa2-temas').hidden = true; // Abre só um painel por vez.
      document.querySelector('[data-acao="camadas"]').setAttribute('aria-expanded', 'false');
    }
    camposRota.hidden = !abertos;
    rotaToggle.setAttribute('aria-expanded', String(abertos));
  }

  mostrarSidebar(false); // Deixa o mapa livre até a pessoa abrir o menu.
  mostrarCamposRota(false);
  rota.hidden = true; // Mantém a visualização inicial livre de painéis de rota.
  campoBusca.addEventListener('focus', () => { rota.hidden = false; });
  rota.addEventListener('keydown', evento => {
    if (evento.key === 'Escape') {
      mostrarCamposRota(false);
      rota.hidden = true;
      document.querySelector('[data-acao="rotas"]')?.focus();
    }
  });
  menuToggle.addEventListener('click', () => mostrarSidebar(sidebar.hidden));
  rotaToggle.addEventListener('click', () => {
    const abrir = camposRota.hidden;
    mostrarCamposRota(abrir);
    if (!abrir) { rota.hidden = true; document.querySelector('[data-acao="rotas"]')?.focus(); }
  });
  sidebar.addEventListener('keydown', evento => {
    if (evento.key === 'Escape') mostrarSidebar(false);
  });

  function normalizarNomeRegiao(nome) {
    return String(nome)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLocaleLowerCase('pt-BR');
  }

  function normalizarMunicipios(lista) {
    if (!Array.isArray(lista)) throw new Error('O catálogo do IBGE não retornou uma lista.');
    const municipios = new Map();
    for (const item of lista) {
      const id = String(item?.id || '');
      const nome = typeof item?.nome === 'string' ? item.nome.trim() : '';
      if (/^\d{7}$/.test(id) && nome) municipios.set(id, { id, nome });
    }
    if (municipios.size < 600) throw new Error('O catálogo recebido está incompleto.');
    return [...municipios.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  function preencherCatalogoMunicipios(lista) {
    municipioSelect.replaceChildren();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Selecione um município...';
    municipioSelect.append(placeholder);

    for (const municipio of lista) {
      const opcao = document.createElement('option');
      opcao.value = municipio.id;
      opcao.textContent = municipio.nome;
      municipioSelect.append(opcao);
    }
    municipioSelect.disabled = lista.length === 0;
    municipioAdicionar.disabled = !municipioSelect.value;
  }

  function lerCatalogoMunicipiosSalvo() {
    try {
      const texto = localStorage.getItem(chaveCatalogoMunicipios);
      return texto ? normalizarMunicipios(JSON.parse(texto)) : [];
    } catch (erro) {
      console.error('Erro ao ler o catálogo local de municípios:', erro);
      return [];
    }
  }

  async function carregarCatalogoMunicipios() {
    if (catalogoMunicipiosPronto) return;
    if (requisicaoMunicipios) return requisicaoMunicipios;

    municipiosSp = lerCatalogoMunicipiosSalvo();
    if (municipiosSp.length) {
      preencherCatalogoMunicipios(municipiosSp);
      estadoCatalogoMunicipios.textContent =
        `Catálogo salvo carregado (${municipiosSp.length} municípios); verificando atualização no IBGE...`;
    } else {
      municipioSelect.disabled = true;
      municipioAdicionar.disabled = true;
      estadoCatalogoMunicipios.textContent = 'Carregando municípios do estado de São Paulo...';
    }

    requisicaoMunicipios = (async () => {
      try {
        const url = 'https://servicodados.ibge.gov.br/api/v1/localidades/estados/SP/municipios?orderBy=nome';
        const resposta = await fetch(url, { signal: AbortSignal.timeout(12000) });
        if (!resposta.ok) throw new Error(`O IBGE respondeu HTTP ${resposta.status}.`);
        municipiosSp = normalizarMunicipios(await resposta.json());
        preencherCatalogoMunicipios(municipiosSp);
        catalogoMunicipiosPronto = true;
        estadoCatalogoMunicipios.textContent =
          `${municipiosSp.length} municípios de São Paulo carregados do catálogo oficial do IBGE.`;
        try {
          localStorage.setItem(chaveCatalogoMunicipios, JSON.stringify(municipiosSp));
        } catch (erro) {
          console.error('Não foi possível guardar o catálogo de municípios:', erro);
          estadoCatalogoMunicipios.textContent += ' O catálogo ficará disponível apenas nesta sessão.';
        }
      } catch (erro) {
        console.error('Não foi possível carregar o catálogo de municípios do IBGE:', erro);
        if (municipiosSp.length) {
          catalogoMunicipiosPronto = true;
          estadoCatalogoMunicipios.textContent =
            `IBGE indisponível; usando o catálogo salvo com ${municipiosSp.length} municípios.`;
        } else {
          estadoCatalogoMunicipios.textContent =
            'Não foi possível carregar o catálogo do IBGE. Confira a conexão e abra Regiões novamente.';
        }
      } finally {
        requisicaoMunicipios = undefined;
      }
    })();
    return requisicaoMunicipios;
  }

  function atualizarListaRegioes() {
    listaRegioes.replaceChildren();
    estadoRegioes.hidden = regioesSalvas.length > 0;
    for (const regiao of regioesSalvas) {
      const linha = document.createElement('div');
      linha.className = 'mapa2-regiao-item';
      const selecionar = document.createElement('button');
      selecionar.type = 'button';
      selecionar.dataset.regiaoId = regiao.id;
      selecionar.textContent = regiao.nome;
      const remover = document.createElement('button');
      remover.type = 'button';
      remover.dataset.regiaoRemover = regiao.id;
      remover.setAttribute('aria-label', `Remover ${regiao.nome}`);
      remover.textContent = 'Remover';
      linha.append(selecionar, remover);
      listaRegioes.append(linha);
    }
  }

  function salvarRegiao({ nome, centro, zoom, municipioId }) {
    const nomeFinal = String(nome || '').trim().slice(0, 60);
    if (!nomeFinal || !Array.isArray(centro) || centro.length !== 2 ||
      !centro.every(Number.isFinite) || Math.abs(centro[0]) > 180 ||
      Math.abs(centro[1]) > 85 || !Number.isFinite(zoom)) {
      estadoRegiao.textContent = 'Não foi possível salvar: confira o nome e a localização da região.';
      return;
    }
    if (regioesSalvas.length >= limiteRegioesSalvas) {
      estadoRegiao.textContent = `O limite de ${limiteRegioesSalvas} regiões salvas foi atingido.`;
      return;
    }
    if (regioesSalvas.some(regiao =>
      normalizarNomeRegiao(regiao.nome) === normalizarNomeRegiao(nomeFinal))) {
      estadoRegiao.textContent = 'Já existe uma região com esse nome.';
      return;
    }

    const regiao = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      nome: nomeFinal,
      centro,
      zoom: Math.min(18, Math.max(2, zoom)),
      ...(municipioId ? { municipioId: String(municipioId) } : {}),
    };
    try {
      const novasRegioes = [...regioesSalvas, regiao];
      localStorage.setItem(chaveRegioes, JSON.stringify(novasRegioes));
      regioesSalvas = novasRegioes;
      atualizarListaRegioes();
      estadoRegiao.textContent = `Região “${regiao.nome}” salva neste navegador.`;
      return regiao;
    } catch (erro) {
      console.error('Erro ao salvar região do mapa:', erro);
      estadoRegiao.textContent = 'Não foi possível salvar. O armazenamento pode estar cheio ou bloqueado.';
    }
  }

  async function adicionarMunicipioComoRegiao() {
    const municipio = municipiosSp.find(item => item.id === municipioSelect.value);
    if (!municipio) {
      estadoRegiao.textContent = 'Selecione um município do catálogo de São Paulo.';
      return;
    }
    if (!mapa) {
      estadoRegiao.textContent = 'Aguarde o mapa carregar antes de criar a região.';
      return;
    }
    if (regioesSalvas.length >= limiteRegioesSalvas) {
      estadoRegiao.textContent = `O limite de ${limiteRegioesSalvas} regiões salvas foi atingido.`;
      return;
    }
    if (regioesSalvas.some(regiao =>
      normalizarNomeRegiao(regiao.nome) === normalizarNomeRegiao(municipio.nome))) {
      estadoRegiao.textContent = `A região “${municipio.nome}” já foi criada.`;
      return;
    }

    municipioAdicionar.disabled = true;
    estadoRegiao.textContent = `Localizando ${municipio.nome} no estado de São Paulo...`;
    try {
      const limitesSp = [-53.2, -25.5, -44, -19.5];
      const resultados = await buscarSugestoesNoMapa(
        `${municipio.nome}, São Paulo, Brasil`,
        [-48.5, -22.3],
        { autocomplete: false, limites: limitesSp, limite: 10 },
      );
      const nomeNormalizado = normalizarNomeRegiao(municipio.nome);
      const lugar = resultados.find(resultado => {
        const tipos = resultado.place_type || [];
        const nomeCorreto = normalizarNomeRegiao(resultado.text || '') === nomeNormalizado;
        const tipoMunicipio = tipos.some(tipo =>
          ['municipality', 'locality', 'place'].includes(tipo));
        const nomeDoEstado = normalizarNomeRegiao(resultado.place_name || '')
          .endsWith('sao paulo, brasil');
        const [longitude, latitude] = resultado.center || [];
        const dentroDeSp = Number.isFinite(longitude) && Number.isFinite(latitude) &&
          longitude >= limitesSp[0] && longitude <= limitesSp[2] &&
          latitude >= limitesSp[1] && latitude <= limitesSp[3];
        return nomeCorreto && tipoMunicipio && nomeDoEstado && dentroDeSp;
      });

      if (!lugar) throw new Error('O serviço de mapas não encontrou esse município em São Paulo.');
      const regiao = salvarRegiao({
        nome: municipio.nome,
        centro: lugar.center,
        zoom: 10,
        municipioId: municipio.id,
      });
      if (!regiao) return;

      regiaoSelecionada = regiao.id;
      regiaoAtual.textContent = regiao.nome;
      mapa.flyTo({ center: regiao.centro, zoom: regiao.zoom });
      estadoRegiao.textContent = `Município “${regiao.nome}” adicionado e centralizado no mapa.`;
    } catch (erro) {
      console.error(`Não foi possível criar a região ${municipio.nome}:`, erro);
      estadoRegiao.textContent = `Não foi possível localizar ${municipio.nome}. ${erro.message}`;
    } finally {
      municipioAdicionar.disabled = !municipioSelect.value;
    }
  }

  try {
    const texto = localStorage.getItem(chaveRegioes);
    if (texto) {
      const dados = JSON.parse(texto);
      const valido = regiao => regiao && typeof regiao.id === 'string' &&
        typeof regiao.nome === 'string' && Array.isArray(regiao.centro) &&
        regiao.centro.length === 2 && regiao.centro.every(Number.isFinite) &&
        Math.abs(regiao.centro[0]) <= 180 && Math.abs(regiao.centro[1]) <= 85 &&
        Number.isFinite(regiao.zoom) && regiao.zoom >= 2 && regiao.zoom <= 18;
      if (!Array.isArray(dados) || !dados.every(valido)) throw new Error('Dados de região inválidos.');
      regioesSalvas = dados;
    }
  } catch (erro) {
    console.error('Erro ao carregar regiões do mapa:', erro);
    estadoRegiao.textContent = 'Não foi possível carregar as regiões salvas neste navegador.';
  }
  atualizarListaRegioes();

  municipioSelect.addEventListener('change', () => {
    municipioAdicionar.disabled = !municipioSelect.value;
  });
  municipioAdicionar.addEventListener('click', adicionarMunicipioComoRegiao);
  adicionarRegiao.addEventListener('click', () => {
    estadoRegiao.textContent = '';
    formularioRegiao.hidden = false;
    formularioRegiao.elements.nome.focus();
  });
  document.getElementById('mapa2-regiao-cancelar').addEventListener('click', () => {
    formularioRegiao.reset();
    formularioRegiao.hidden = true;
    estadoRegiao.textContent = '';
  });
  formularioRegiao.addEventListener('submit', evento => {
    evento.preventDefault();
    const nome = formularioRegiao.elements.nome.value.trim();
    if (!nome || !mapa) {
      estadoRegiao.textContent = 'Informe um nome e aguarde o mapa carregar.';
      return;
    }
    const regiao = salvarRegiao({
      nome,
      centro: mapa.getCenter().toArray(),
      zoom: mapa.getZoom(),
    });
    if (regiao) {
      formularioRegiao.reset();
      formularioRegiao.hidden = true;
    }
  });
  listaRegioes.addEventListener('click', evento => {
    const remover = evento.target.closest('[data-regiao-remover]');
    if (remover) {
      const novasRegioes = regioesSalvas.filter(regiao => regiao.id !== remover.dataset.regiaoRemover);
      try {
        localStorage.setItem(chaveRegioes, JSON.stringify(novasRegioes));
        if (regiaoSelecionada === remover.dataset.regiaoRemover) {
          regiaoSelecionada = undefined;
          regiaoAtual.textContent = 'Nenhuma região';
        }
        regioesSalvas = novasRegioes;
        atualizarListaRegioes();
        estadoRegiao.textContent = 'Região removida.';
      } catch (erro) {
        console.error('Erro ao remover região do mapa:', erro);
        estadoRegiao.textContent = 'Não foi possível remover a região salva.';
      }
      return;
    }
    const botao = evento.target.closest('[data-regiao-id]');
    const regiao = regioesSalvas.find(item => item.id === botao?.dataset.regiaoId);
    if (!regiao || !mapa) {
      avisar('Não foi possível centralizar o mapa nessa região.');
      return;
    }
    regiaoSelecionada = regiao.id;
    regiaoAtual.textContent = regiao.nome;
    mapa.flyTo({ center: regiao.centro, zoom: regiao.zoom });
    dialogoRegioes.close();
    avisar(`Mapa centralizado em ${regiao.nome}.`);
  });
  dialogoRegioes.addEventListener('close', () => {
    formularioRegiao.hidden = true;
    formularioRegiao.reset();
  });

  // Um único mapa de ações liga botões e atalhos aos mesmos comportamentos.
  const acoes = {
    'contato-emergencia'() { dialogoContato.showModal(); },
    camadas() {
      const botao = document.querySelector('[data-acao="camadas"]');
      const painel = document.getElementById('mapa2-temas');
      const aberto = botao.getAttribute('aria-expanded') !== 'true';
      botao.setAttribute('aria-expanded', String(aberto));
      painel.hidden = !aberto;
      if (aberto && !camposRota.hidden) mostrarCamposRota(false); // Evita sobrepor os controles.
    },
    alertas() {
      selecionarAba('alertas');
      if (sidebar.hidden) mostrarSidebar(true);
      alertas.focus();
    },
    noticias() {
      selecionarAba('noticias');
      if (sidebar.hidden) mostrarSidebar(true);
      abaNoticias.focus();
    },
    rotas() {
      if (!sidebar.hidden) mostrarSidebar(false);
      mostrarCamposRota(true);
      rota.elements.partida.focus();
    },
    'transporte-publico'() { mostrarPainelTransporte(painelTransporte.hidden); },
    regiao() {
      atualizarListaRegioes();
      dialogoRegioes.showModal();
      carregarCatalogoMunicipios();
    },
    aproximar() { mapa?.zoomIn(); },
    afastar() { mapa?.zoomOut(); },
    'girar-esquerda'() { if (mapa) { seguirDirecao = false; mapa.rotateTo(mapa.getBearing() - 25, { duration: 0 }); } },
    'girar-direita'() { if (mapa) { seguirDirecao = false; mapa.rotateTo(mapa.getBearing() + 25, { duration: 0 }); } },
    'marcar-partida'() { marcarNoMapa(campoPartida); },
    'marcar-destino'() { marcarNoMapa(campoDestino); },
    apoio() { // Abre a camada de pontos cadastrados na região visível.
      if (!mapa) { avisar('O mapa interativo está indisponível.'); return; } // Trata ausência do mapa.
      if (mapa.getZoom() < 14) mapa.easeTo({ zoom: 15 }); // Aproxima para exibir serviços.
      definirCamada('apoio', true); // Liga os pontos de apoio.
      avisar('Pontos de apoio ativados.'); // Confirma a ação.
    },
    reportar() {
      if (!noticiasLocais) { avisar('O mapa interativo está indisponível.'); return; }
      if (campoParaMarcar) cancelarMarcacao();
      alertasLocais?.cancelarSelecao();
      if (!sidebar.hidden) mostrarSidebar(false);
      mostrarCamposRota(false);
      noticiasLocais.abrirFormulario(); // Abre a notícia antes de solicitar uma coordenada.
    },
    'criar-alerta'() {
      if (!alertasLocais) { avisar('O mapa interativo está indisponível.'); return; }
      if (campoParaMarcar) cancelarMarcacao();
      noticiasLocais?.cancelarSelecao();
      if (!sidebar.hidden) mostrarSidebar(false);
      mostrarCamposRota(false);
      alertasLocais.iniciarCriacao();
    },
    emergencia() { mostrarDialogo('Emergência', 'Em caso de emergência, acione os serviços públicos de atendimento da sua região.'); },
    compartilhar: compartilharMapa,
    'corrigir-localizacao'() { corrigirPosicaoNoMapa(); },
    'usar-ponto-busca'() {
      if (!ultimoResultadoBusca) return;
      if (ultimoResultadoBusca.pontoExplicito) definirPosicaoManual(ultimoResultadoBusca);
      else corrigirPosicaoNoMapa();
    },
    'voltar-gps'() { localizarUsuario(true); },
    localizar() { localizarUsuario(); },
    'localizar-partida'() { localizarUsuario(true); },
    privacidade: abrirPrivacidade,
  };

  document.querySelectorAll('[data-acao]').forEach(botao => {
    botao.addEventListener('click', () => {
      const acao = botao.dataset.acao;
      if (acao.startsWith('camada-') || acao.startsWith('modo-')) alternarCamada(botao, acao);
      else acoes[acao]?.();
    });
  });
  const acaoInicial = new URLSearchParams(window.location.search).get('acao');
  if (['rotas', 'alertas', 'contato-emergencia', 'transporte-publico'].includes(acaoInicial)) {
    acoes[acaoInicial]();
  } else if (['apoio', 'reportar'].includes(acaoInicial)) {
    // These need a loaded map; MapLibre's load event fires once.
    if (mapa?.loaded()) acoes[acaoInicial]();
    else mapa?.once('load', () => acoes[acaoInicial]());
  }
})();
