function renderizarTextoComFontes(elemento, texto) {
  elemento.replaceChildren();
  const padrao = /https?:\/\/[^\s<>]+/g;
  let inicio = 0;
  for (const resultado of texto.matchAll(padrao)) {
    const endereco = resultado[0].replace(/[.,;!?]+$/, '');
    elemento.append(document.createTextNode(texto.slice(inicio, resultado.index)));
    const link = document.createElement('a');
    link.href = endereco;
    link.textContent = endereco;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.overflowWrap = 'anywhere';
    elemento.append(link);
    inicio = resultado.index + endereco.length;
  }
  elemento.append(document.createTextNode(texto.slice(inicio)));
}

(function () {
  'use strict';

  // const = valor que NÃO é trocado depois (a maioria das variáveis daqui)
  // let   = valor que MUDA ao longo do código (contadores e o link "atual" do menu)

  // Aviso para conferir no Console (F12) se o script carregou
  console.log('noticias: JavaScript carregado');

  // Lê ou grava um valor no navegador (localStorage).
  //   store('chave')        -> lê
  //   store('chave', valor) -> grava
  // O try/catch evita erro caso o navegador bloqueie o armazenamento.
  function store(key, val) {
    try {
      if (val === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, val);
    } catch (e) { return null; }
  }

  /* FILTROS (TODOS, SEGURANÇA, CLIMA...)*/

  const chips  = document.querySelectorAll('.chip[data-filter]');             // botões de filtro
  const items  = document.querySelectorAll('[data-cat]');        // tudo que tem categoria (cards e relatos)

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      const f = chip.dataset.filter; // categoria do botão (ex.: "clima")

      // Só o botão clicado recebe a classe "active" (é ela que deixa amarelo)
      chips.forEach(function (c) {
        const on = c === chip;
        c.classList.toggle('active', on);
        c.setAttribute('aria-pressed', on);
      });

      // Mostra o card se o filtro for "todos" ou se a categoria for igual; senão esconde
      items.forEach(function (el) {
        el.hidden = !(f === 'todos' || el.dataset.cat === f);
      });

    });
  });


  // Só o item clicado recebe "active" (fundo azul); os outros perdem
  const live = document.querySelectorAll('.live-item');
  live.forEach(function (btn) {
    btn.addEventListener('click', function () {
      live.forEach(function (b) {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on);
      });
    });
  });
  /* MENU: TRAÇO AMARELO QUE SE MOVE  */

  // Em vez de um traço fixo embaixo de "Notícias", existe UM traço só que desliza:
  //  - passou o mouse (ou Tab) em um link -> o traço vai para ele
  //  - tirou o mouse do menu              -> o traço volta para o link "atual"
  //  - clicou em uma seção (#mapa etc.)   -> esse link passa a ser o "atual"
  const menuMobile = document.querySelector('.header > .menu-mobile'); // Usa o painel compacto de Notícias.
  menuMobile?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => { // Fecha o menu ao abrir o destino escolhido.
      menuMobile.open = false;
    });
  });
  const nav = document.querySelector('.nav');
  if (nav) {
    const navLinks = nav.querySelectorAll('a');
    let current = nav.querySelector('[aria-current]'); // onde o traço "descansa" (começa em Notícias). let porque troca ao clicar

    // Cria o traço e avisa o CSS que o JS está ativo (assim o CSS esconde os traços antigos)
    const bar = document.createElement('span');
    bar.className = 'nav-indicator';
    bar.setAttribute('aria-hidden', 'true');
    nav.appendChild(bar);
    nav.classList.add('has-indicator');

    // Leva o traço para baixo de um link: ajusta a largura e a posição (x e y)
    function moveBar(link) {
      if (!link) { bar.style.opacity = '0'; return; } // sem link atual: esconde o traço
      bar.style.opacity = '1';
      bar.style.width = link.offsetWidth + 'px';
      bar.style.transform = 'translate(' + link.offsetLeft + 'px,' + (link.offsetTop + link.offsetHeight - 1) + 'px)';
    }

    // Coloca o traço no lugar SEM animação (usado ao abrir a página e ao redimensionar)
    function snap() {
      bar.classList.remove('ready');   // sem "ready" não há animação no CSS
      moveBar(current);
      bar.getBoundingClientRect();     // força o navegador a aplicar a posição agora
      bar.classList.add('ready');      // a partir daqui os movimentos são animados
    }

    // Define qual link é o "atual" (negrito + traço descansa nele)
    function setCurrent(link) {
      navLinks.forEach(function (l) { l.removeAttribute('aria-current'); });
      const isSection = link.getAttribute('href').charAt(0) === '#';
      link.setAttribute('aria-current', isSection ? 'location' : 'page');
      current = link;
      moveBar(current);
    }

    navLinks.forEach(function (link) {
      link.addEventListener('mouseenter', function () { moveBar(link); });
      link.addEventListener('focus',      function () { moveBar(link); });
      link.addEventListener('blur',       function () { moveBar(current); });

      link.addEventListener('click', function (e) {
        if (link.getAttribute('href').charAt(0) === '#') {
          setCurrent(link);                        // seção desta página: o traço fica nela
        } else if (link.pathname === location.pathname) {
          e.preventDefault();                      // link da própria página (Notícias): não recarrega,
          window.scrollTo({ top: 0, behavior: 'smooth' }); // volta ao topo
          setCurrent(link);
        }
        // links para outras páginas funcionam normalmente
      });
    });

    nav.addEventListener('mouseleave', function () { moveBar(current); });

    // Recalcula a posição quando a tela muda de tamanho ou a fonte termina de carregar
    snap();
    window.addEventListener('resize', snap);
    window.addEventListener('load', snap);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(snap);
  }
})();


/* Mostra a foto da sessão atual no botão Minha conta. */
const clienteNoticias = window.clienteCabecalho; // Reusa a sessão do cabeçalho no feed.

/* Manchetes recentes, consultadas no RSS da Agência Brasil. */
(function () { // Isola as variáveis do feed das outras seções da página.
  const fonte = 'https://agenciabrasil.ebc.com.br/rss/ultimasnoticias/feed.xml'; // Publica as notícias com a data de origem.
  const fuso = 'America/Sao_Paulo'; // Define o dia e a hora de Brasília.
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: fuso }); // Compara datas sem depender do fuso do aparelho.
  const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, hour: '2-digit', minute: '2-digit' }); // Formata o horário exibido.
  const status = document.getElementById('status-noticias-reais'); // Informa a fonte e o estado da consulta.
  const secao = document.getElementById('manchetes-hoje'); // Limita a atualização à primeira seção.
  const destaque = secao.querySelector('.hero-main'); // Reserva o primeiro resultado para o destaque.
  const laterais = secao.querySelector('.hero-side'); // Recebe até três resultados adicionais.
  const botoesRegiao = document.querySelectorAll('[data-feed-regiao]'); // Dá acesso às visões nacional e local.
  const normalizar = texto => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(); // Ignora acentos na comparação de textos.
  let noticias = []; // Mantém a última lista recebida enquanto a página está aberta.
  let atualizado; // Guarda a hora da última consulta bem-sucedida.
  let falhou = false; // Registra se a atualização mais recente falhou.
  let regiao = 'brasil'; // Abre com notícias nacionais.
  let categoria = 'todos'; // Abre sem restringir a editoria.

  function https(valor) { // Valida links e imagens antes de levar os endereços para a página.
    try { const url = new URL(valor); return url.protocol === 'https:' ? url.href : ''; } // Aceita endereços HTTPS válidos.
    catch { return ''; } // Ignora endereços ausentes ou inválidos.
  } // Encerra a validação.

  function lerNoticias(xml) { // Converte os itens RSS em objetos que o site consegue exibir.
    const documento = new DOMParser().parseFromString(xml, 'application/xml'); // Interpreta o RSS como XML.
    if (documento.querySelector('parsererror') || !documento.querySelector('rss > channel')) throw new Error('RSS inválido'); // Rejeita respostas incompletas.
    const unicas = new Map(); // Evita repetir uma publicação na tela.
    for (const item of documento.querySelectorAll('item')) { // Lê cada notícia do feed.
      const ler = tag => item.getElementsByTagName(tag)[0]?.textContent.trim() ?? ''; // Lê texto sem executar HTML da fonte.
      const link = https(ler('link')); // Obtém o endereço da publicação original.
      const titulo = ler('title'); // Lê a manchete.
      const data = new Date(ler('pubDate')); // Usa a data de publicação do veículo.
      if (!link || !titulo || !Number.isFinite(data.getTime())) continue; // Ignora entradas inválidas.
      const texto = normalizar([titulo, ler('category'), ler('description').replace(/<[^>]*>/g, ' ')].join(' ')); // Indexa termos para os filtros.
      unicas.set(link, { link, titulo, data, texto, foto: https(ler('imagem-destaque')) }); // Guarda só os dados usados na interface.
    } // Encerra a leitura de itens.
    return [...unicas.values()].sort((a, b) => b.data - a.data); // Ordena da mais recente para a mais antiga.
  } // Encerra a leitura do feed.

  const categorias = { // Classifica o texto para os atalhos existentes.
    seguranca: /seguranca|policia|roubo|furto|crime/, // Reconhece termos relacionados a segurança pública.
    clima: /chuva|alagamento|enchente|temporal|onda de calor|frente fria|meteorolog/, // Reconhece chuva, alagamentos e outros fenômenos do clima.
    mobilidade: /transito|onibus|metro\b|rodovia|ferrovia|transporte/, // Reconhece trânsito e meios de transporte.
    apoio: /saude|assistencia social|defensoria|abrigo|atendimento/, // Reconhece serviços de saúde, assistência e atendimento.
  }; // Encerra o conjunto de filtros.

  function definirFoto(img, url) { // Permite exibir a notícia mesmo sem uma imagem disponível.
    img.hidden = !url; // Oculta a imagem quando o RSS não tem capa.
    img.style.display = url ? '' : 'none'; // Evita mostrar espaço vazio quando a capa faltar.
    if (url) img.src = url; // Carrega a foto publicada pela fonte.
    else img.removeAttribute('src'); // Remove uma capa antiga ao trocar o resultado.
  } // Encerra a atualização da capa.

  function ocultarFotoComErro(evento) { // Retira a imagem se a fonte não conseguir entregá-la.
    definirFoto(evento.currentTarget, ''); // Mantém o título e o link disponíveis.
  } // Encerra o tratamento da falha de imagem.

  destaque.querySelector('img').addEventListener('error', ocultarFotoComErro); // Protege o destaque contra imagens quebradas.

  function rotuloPublicacao(data, hoje) { // Mostra a data real de cada matéria.
    const quando = dia.format(data) === hoje ? 'Hoje' : data.toLocaleDateString('pt-BR', { timeZone: fuso, day: '2-digit', month: '2-digit' });
    return 'Agência Brasil · ' + quando + ', ' + hora.format(data);
  }

  function renderizar() { // Prioriza as matérias de hoje e completa com as recentes.
    let cidade = ''; // Permite que visitantes usem o feed nacional sem cadastro.
    try { cidade = localStorage.getItem('conexao-segura:cidade')?.trim() ?? ''; } catch {} // Lê a preferência local, quando disponível.
    const hoje = dia.format(new Date()); // Calcula o dia atual antes de filtrar.
    const termosCidade = normalizar(cidade); // Prepara o nome da cidade para comparação.
    const limite = Date.now() - 72 * 60 * 60 * 1000; // Preenche a lista com matérias de até três dias.
    const resultados = noticias.filter(item => item.data.getTime() >= limite // Mantém as mais recentes primeiro.
      && (regiao === 'brasil' || (termosCidade && (' ' + item.texto.replace(/[^a-z0-9]+/g, ' ') + ' ').includes(' ' + termosCidade.replace(/[^a-z0-9]+/g, ' ') + ' '))) // Só mostra matérias que mencionam a cidade no filtro local.
      && (categoria === 'todos' || categorias[categoria]?.test(item.texto))).slice(0, 4); // Seleciona no máximo quatro matérias da categoria.
    const [principal, ...restantes] = resultados; // Separa a manchete e a coluna de apoio.
    secao.style.display = principal ? '' : 'none'; // Só ocupa espaço quando há notícias para mostrar.
    destaque.style.display = principal ? '' : 'none'; // Mantém o destaque fechado sem resultado.
    laterais.hidden = !restantes.length; // Libera a coluna quando o recorte tem somente uma manchete.
    laterais.replaceChildren(); // Remove cards da seleção anterior.
    if (principal) { // Atualiza o destaque somente quando existe uma matéria.
      const link = destaque.querySelector('h1 a'); // Seleciona o link de título.
      link.href = principal.link; // Abre a notícia original.
      link.textContent = principal.titulo; // Coloca o título como texto seguro.
      destaque.querySelector('.hero-tag').textContent = rotuloPublicacao(principal.data, hoje); // Mostra o horário da publicação.
      definirFoto(destaque.querySelector('img'), principal.foto); // Usa a capa quando disponível.
    } // Encerra a atualização do destaque.
    for (const noticia of restantes) { // Monta um card para cada matéria adicional.
      const card = document.createElement('a'); // O cartão inteiro abre a notícia.
      card.className = 'side-card'; // Reusa o estilo já existente.
      card.href = noticia.link; // Liga o card à fonte original.
      if (noticia.foto) { // Inclui a miniatura apenas quando existe uma imagem.
        const foto = document.createElement('img'); // Cria uma imagem decorativa.
        foto.alt = ''; // O título do card já descreve a notícia.
        foto.addEventListener('error', ocultarFotoComErro); // Mantém o card se a foto falhar.
        definirFoto(foto, noticia.foto); // Define a miniatura da matéria.
        card.append(foto); // Adiciona a foto ao cartão.
      } // Encerra a montagem da miniatura.
      const corpo = document.createElement('div'); // Agrupa fonte, horário e título.
      const fonteHorario = document.createElement('span'); // Reserva a etiqueta da fonte.
      fonteHorario.className = 'tag'; // Reusa o estilo das etiquetas.
      fonteHorario.textContent = rotuloPublicacao(noticia.data, hoje); // Indica quando a notícia foi publicada.
      const titulo = document.createElement('p'); // Reserva espaço para a manchete.
      titulo.textContent = noticia.titulo; // Insere o texto do RSS.
      corpo.append(fonteHorario, titulo); // Monta o texto do card.
      card.append(corpo); // Coloca o conteúdo dentro do link.
      laterais.append(card); // Exibe a matéria na coluna lateral.
    } // Encerra a montagem dos cards.
    if (regiao === 'local' && !cidade) status.textContent = 'Salve sua cidade em Minha conta para usar Minha região.'; // Explica o requisito do filtro.
    else if (falhou && !principal) status.textContent = 'Não foi possível atualizar as notícias recentes. Tente novamente em instantes.'; // Explica quando a fonte não respondeu.
    else if (!atualizado) status.textContent = 'Buscando notícias recentes…'; // Mostra que a primeira consulta ainda não terminou.
    else if (!principal) status.textContent = regiao === 'local' ? 'Nenhuma matéria recente encontrada para ' + cidade + ' neste recorte.' : 'Nenhuma matéria recente neste recorte.'; // Explica a ausência de resultados.
    else status.textContent = (regiao === 'local' ? cidade : 'Brasil') + ' · Agência Brasil · ' + (falhou ? 'Última consulta bem-sucedida às ' : 'Atualizado às ') + hora.format(atualizado); // Informa fonte e horário da consulta.
  } // Encerra a atualização da interface.

  for (const botao of botoesRegiao) { // Liga as opções de abrangência.
    botao.addEventListener('click', () => { // Troca o recorte sem nova consulta.
      regiao = botao.dataset.feedRegiao; // Guarda a região selecionada.
      botoesRegiao.forEach(opcao => { // Percorre os botões para indicar qual região está selecionada.
        opcao.setAttribute('aria-pressed', String(opcao === botao)); // Informa a seleção às tecnologias assistivas.
        opcao.classList.toggle('active', opcao === botao); // Aplica o destaque visual ao botão selecionado.
      }); // Atualiza o estado dos controles.
      renderizar(); // Refaz os cards com a seleção atual.
    }); // Encerra o clique de região.
  } // Encerra a configuração dos botões.
  for (const chip of document.querySelectorAll('[data-filter]')) { // Usa os filtros já presentes na página.
    chip.addEventListener('click', () => { categoria = chip.dataset.filter; renderizar(); }); // Atualiza também o destaque.
  } // Encerra a configuração de categorias.

  async function atualizarNoticias() { // Consulta diretamente o RSS que aceita acesso do navegador.
    try { // Trata falhas sem inventar conteúdo.
      const resposta = await fetch(fonte, { cache: 'no-cache', signal: AbortSignal.timeout(10000) }); // Revalida a publicação e limita a espera.
      if (!resposta.ok) throw new Error('Feed indisponível'); // Trata respostas HTTP de erro.
      noticias = lerNoticias(await resposta.text()); // Organiza as manchetes retornadas.
      atualizado = new Date(); // Guarda a hora real dessa atualização.
      falhou = false; // Limpa o aviso de erro após uma consulta bem-sucedida.
    } catch { falhou = true; } // Mantém a lista anterior enquanto ela ainda for de hoje.
    renderizar(); // Exibe a lista ou informa o motivo de não haver resultados.
  } // Encerra a consulta.

  atualizarNoticias(); // Carrega as notícias ao abrir a página.
  setInterval(atualizarNoticias, 5 * 60 * 1000); // Consulta novamente a cada cinco minutos com a página aberta.
})(); // Encerra o feed de manchetes.


/* Publicações e comentários compartilhados pelo Supabase. */
(function () { // Isola o estado do feed das outras seções da página.
  const pegar = id => document.getElementById(id); // Localiza os controles pelo ID.
  const lista = pegar('comunidade-lista'); // Recebe publicações ou comentários.
  const aviso = pegar('comunidade-vazio'); // Informa o estado atual do feed.
  const post = pegar('comunidade-post'); // Abre uma publicação com sua conversa.
  const criar = pegar('comunidade-criar'); // Abre o formulário de publicação.
  const publicar = pegar('comunidade-publicar'); // Controla o envio de notícias.
  const comentar = pegar('comunidade-comentar'); // Controla o envio de comentários.
  const botoes = document.querySelectorAll('[data-comunidade]'); // Seleciona os modos do feed.
  const colunasPost = 'id,autor,texto,foto,criado_em,latitude,longitude'; // Consulta só os campos visíveis.
  const colunasComentario = 'id,publicacao_id,autor,texto,criado_em'; // Omite os identificadores das contas.
  const formatoData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); // Formata a data das interações.
  let modo = 'publicacoes'; // Inicia no feed de notícias.
  const exemplos = [ // Mantém publicações ilustrativas disponíveis mesmo com o feed real vazio.
    { id: 'exemplo-onibus', autor: 'Equipe Conexão Segura', texto: 'Obra muda o trajeto dos ônibus. Confira o ponto de embarque antes de sair.', foto: '../assets/index/noticia-onibus.png' }, // Ilustra uma atualização de mobilidade.
    { id: 'exemplo-pracas', autor: 'Equipe Conexão Segura', texto: 'Uma nova área de lazer no bairro vira ponto de encontro da comunidade.', foto: '../assets/index/noticia-pracas.png' } // Ilustra uma notícia comunitária.
  ]; // Encerra os exemplos do feed.
  const comentariosExemplo = [ // Ilustra a conversa sem gravar mensagens fictícias no Supabase.
    { id: 'exemplo-comentario', autor: 'Moradora do bairro', texto: 'Obrigada pelo aviso! Vou conferir o ponto antes de sair.', publicacao: exemplos[0] } // Relaciona o comentário à notícia ilustrativa.
  ]; // Encerra os comentários de exemplo.
  let aberto; // Guarda o ID da publicação aberta.
  let revisaoFeed = 0; // Evita que uma resposta antiga sobrescreva a seleção atual.
  let revisaoConversa = 0; // Evita mostrar os comentários de um post já fechado.
  let assinaturaFeed = ''; // Evita recriar os botões se nada mudou.
  let assinaturaConversa = ''; // Evita recriar os comentários se nada mudou.
  const chaveComentariosTeste = 'conexao-segura:comentarios-exemplo'; // Persiste a conversa de demonstração no navegador.
  const meusComentarios = new Set(); // Identifica os comentários publicados nesta sessão pelo ID devolvido pelo banco.
  let perfilComentario; // Guarda a identidade da conta autenticada.
  const acoesPost = post.querySelectorAll('[data-post-acao]'); // Obtém a barra de ações da conversa.
  const statusAcoes = pegar('comunidade-acoes-status'); // Localiza o retorno dos botões.
  let publicacaoAtual; // Guarda a publicação que recebe as ações.
  let idConta; // Identifica a conta usada para guardar preferências.
  let sessao = false; // Marca quando o Supabase reconhece o usuário.

  async function consultarSessao() { // Verifica se há uma sessão válida neste navegador.
    if (!clienteNoticias) return; // Mantém a ação indisponível se a biblioteca não carregar.
    const { data, error } = await clienteNoticias.auth.getUser(); // Confirma a sessão com o Supabase.
    sessao = !error && Boolean(data?.user);
    if (sessao) { // Prepara a identidade para os comentários do usuário.
      idConta = data.user.id; // Separa as ações das contas neste navegador.
      const metadados = data.user.user_metadata || {}; // Lê os dados do perfil autenticado.
      let fotoLocal; // Reserva a foto configurada em Minha conta.
      try { fotoLocal = localStorage.getItem('conexao-segura:foto-perfil:' + data.user.id); } catch {} // Continua com a foto do Google se o navegador bloquear o armazenamento.
      perfilComentario = { autor: metadados.nome || metadados.full_name || metadados.name || 'Membro da comunidade', avatar: fotoLocal || metadados.avatar_url || metadados.picture }; // Usa o nome e a foto da conta logada.
    } // Finaliza a leitura da identidade. // Somente uma conta conectada pode ler e publicar.
  } // Encerra a consulta.

  function definirFoto(img, valor) { // Limita a exibição ao formato gerado pelo editor.
    const fotoExemplo = exemplos.some(item => item.foto === valor); // Reconhece apenas as imagens locais dos exemplos.
    const valida = fotoExemplo || /^data:image\/(?:jpeg|webp|png);base64,/.test(valor || ''); // Reconhece fotos de formatos aceitos.
    img.hidden = !valida; // Oculta a imagem para posts sem foto.
    if (valida) img.src = valor; // Carrega a foto da publicação.
    else img.removeAttribute('src'); // Limpa uma foto anterior.
  } // Encerra a aplicação da imagem.

  async function completarAutores(itens) { // Busca nome e foto pelos IDs dos comentários.
    if (!itens.length) return; // Evita consultar uma conversa vazia.
    const { data } = await clienteNoticias.rpc('comunidade_autores_comentarios', { ids: itens.map(item => item.id) }); // Recebe apenas a identidade pública.
    const autores = new Map((data || []).map(autor => [autor.id, autor])); // Indexa os perfis por comentário.
    for (const item of itens) { // Aplica a identidade sem confundir pessoas com o mesmo nome.
      Object.assign(item, autores.get(item.id)); // Usa a identidade cadastrada no Supabase quando disponível.
      if (meusComentarios.has(item.id)) Object.assign(item, perfilComentario, { fotoLocal: true }); // Usa a mesma foto da conta nos novos comentários próprios.
    } // Mantém o nome gravado se o perfil estiver indisponível.
  } // Encerra a busca dos autores.

  function lerComentariosTeste() { // Recupera os comentários de demonstração deste navegador.
    try { return JSON.parse(localStorage.getItem(chaveComentariosTeste) || '[]'); } catch { return []; } // Mantém os exemplos disponíveis se o armazenamento falhar.
  } // Encerra a leitura.

  function montarAutor(item) { // Monta a identificação compartilhada pelas duas listas.
    const autor = document.createElement('span'); // Agrupa a foto e o nome.
    autor.className = 'comunidade-autor'; // Aplica o alinhamento de perfil.
    const avatar = document.createElement('span'); // Reserva o espaço da foto ou da inicial.
    avatar.className = 'comunidade-avatar'; // Mantém o retrato circular.
    avatar.setAttribute('aria-hidden', 'true'); // O nome ao lado já identifica o autor.
    const nome = item.autor || 'Membro da comunidade'; // Cobre contas sem nome preenchido.
    avatar.textContent = Array.from(nome)[0].toLocaleUpperCase('pt-BR'); // Exibe a inicial enquanto a foto carrega.
    if (/^https:\/\/[a-z0-9-]+[.]googleusercontent[.]com\//.test(item.avatar || '') || (item.fotoLocal && /^data:image\/(?:webp|png|jpeg);base64,/.test(item.avatar || ''))) { // Aceita somente fotos do provedor esperado.
      const imagem = document.createElement('img'); // Cria a foto sem inserir HTML da conta.
      imagem.alt = ''; // Evita repetir o nome.
      imagem.referrerPolicy = 'no-referrer'; // Preserva a origem da visita.
      imagem.addEventListener('load', () => avatar.replaceChildren(imagem), { once: true }); // Troca a inicial só quando a imagem abre.
      imagem.src = item.avatar; // Solicita a foto de perfil.
    } // Finaliza o carregamento opcional.
    const rotulo = document.createElement('strong'); // Dá destaque ao nome.
    rotulo.textContent = nome; // Exibe o nome inclusive no próprio comentário.
    autor.append(avatar, rotulo); // Junta a foto e o nome.
    return autor; // Entrega a identificação pronta.
  } // Encerra a montagem do autor.

  async function carregarConversa() { // Busca os comentários compartilhados do post aberto.
    const id = aberto; // Guarda a publicação que originou o pedido.
    if (!id || exemplos.some(item => item.id === id)) return; // Não consulta quando a conversa está fechada.
    const revisao = ++revisaoConversa; // Identifica esta consulta.
    const area = pegar('comunidade-post-comentarios'); // Localiza o espaço da conversa.
    const { data, error } = await clienteNoticias.from('comunidade_comentarios') // Abre a tabela de comentários.
      .select(colunasComentario).eq('publicacao_id', id).order('criado_em', { ascending: false }).order('id', { ascending: false }).limit(100); // Busca até 100 comentários recentes deste post.
    if (revisao !== revisaoConversa || aberto !== id) return; // Ignora respostas atrasadas.
    if (error) { assinaturaConversa = ''; area.textContent = 'Não foi possível carregar os comentários.'; return; } // Mostra a falha sem misturar conversas.
    await completarAutores(data); // Busca as fotos antes de montar a conversa.
    if (revisao !== revisaoConversa || aberto !== id) return; // Descarta a resposta se o post tiver mudado.
    const assinatura = JSON.stringify(data); // Compara a lista com o que já aparece na tela.
    if (assinatura === assinaturaConversa) return; // Preserva a rolagem quando a conversa não mudou.
    assinaturaConversa = assinatura; // Lembra os comentários exibidos.
    area.replaceChildren(); // Limpa a lista anterior.
    for (const item of data.slice().reverse()) { // Mostra a conversa em ordem de publicação.
      const linha = document.createElement('p'); // Cria um comentário como texto seguro.
      linha.append(montarAutor(item), formatoData.format(new Date(item.criado_em)), document.createElement('br'), item.texto); // Exibe perfil, horário e mensagem.
      area.append(linha); // Insere o comentário na conversa.
    } // Encerra a montagem.
    if (!data.length) area.textContent = 'Ainda não há comentários.'; // Explica o estado inicial.
  } // Encerra o carregamento da conversa.

  function criarLinhaTeste(mensagem) { // Mostra um comentário de teste na conversa aberta.
    const linha = document.createElement('p'); // Cria a linha da mensagem.
    linha.append(montarAutor(mensagem), mensagem.texto); // Exibe o nome, a foto e o texto.
    pegar('comunidade-post-comentarios').append(linha); // Insere a mensagem na publicação.
  } // Encerra a montagem do comentário.

  function lerAcao(id, acao) { // Recupera curtidas e salvos deste navegador.
    try { return localStorage.getItem('comunidade:' + idConta + ':' + acao + ':' + id) === '1'; } catch { return false; } // Usa o ID da conta como parte da chave.
  }

  function prepararAcoes(item) { // Atualiza a barra ao abrir uma publicação.
    publicacaoAtual = item; // Define qual publicação recebe as ações.
    statusAcoes.textContent = ''; // Limpa o retorno da publicação anterior.
    for (const botao of acoesPost) { // Sincroniza os botões que ficam pressionados.
      if (botao.hasAttribute('aria-pressed')) botao.setAttribute('aria-pressed', String(lerAcao(item.id, botao.dataset.postAcao))); // Restaura curtida ou favorito.
      if (botao.dataset.postAcao === 'republicar') botao.disabled = !item.criado_em; // Mantém exemplos fora do feed real.
    }
  }

  for (const botao of acoesPost) botao.addEventListener('click', async () => { // Liga os atalhos à publicação aberta.
    const item = publicacaoAtual; // Guarda o post que recebeu o clique.
    if (!item) return; // Aguarda a abertura de uma publicação.
    const acao = botao.dataset.postAcao; // Identifica a ação do botão.
    if (acao === 'compartilhar') { // Abre o compartilhamento do dispositivo ou copia o link.
      const url = new URL(location.pathname, location.origin); // Mantém o endereço da página atual.
      url.searchParams.set('publicacao', item.id); // Inclui o ID para abrir a conversa.
      try { // Trata cancelamento do seletor de compartilhamento.
        if (navigator.share) await navigator.share({ title: 'Publicação do Conexão Segura', url: url.href }); // Usa o menu nativo quando disponível.
        else { await navigator.clipboard.writeText(url.href); statusAcoes.textContent = 'Link copiado.'; } // Copia o link no desktop.
      } catch (erro) { // Mantém uma alternativa se a área de transferência estiver bloqueada.
        if (erro.name !== 'AbortError') window.prompt('Copie o link da publicação', url.href); // Mostra o endereço para cópia manual.
      }
      return; // Encerra o compartilhamento.
    }
    if (!sessao) { window.location.assign('login.html'); return; } // Pede login para ações da conta.
    if (acao === 'comentar') { pegar('comunidade-comentario').focus(); return; } // Leva ao campo da conversa.
    if (acao === 'republicar') { // Prepara um rascunho atribuído para revisão.
      post.close(); // Libera a janela da conversa.
      pegar('comunidade-adicionar').click(); // Abre o editor existente.
      const campo = pegar('comunidade-publicacao-texto'); // Localiza o texto da nova publicação.
      const referencia = new URL(location.pathname, location.origin); // Monta o endereço da publicação original.
      referencia.searchParams.set('publicacao', item.id); // Vincula o rascunho à publicação de origem.
      const cabecalho = 'Republicação de ' + item.autor + ':\n\n'; // Preserva o crédito do autor.
      const rodape = '\n\nOriginal: ' + referencia.href; // Inclui o link de origem no texto.
      campo.value = cabecalho + item.texto.slice(0, Math.max(0, 800 - cabecalho.length - rodape.length)) + rodape; // Respeita o limite do formulário.
      campo.focus(); // Deixa a pessoa revisar antes de publicar.
      return; // Aguarda o envio explícito no editor.
    }
    const ativo = !lerAcao(item.id, acao); // Alterna a curtida ou o favorito.
    try { // Só muda o botão após salvar a preferência.
      const chave = 'comunidade:' + idConta + ':' + acao + ':' + item.id; // Separa as preferências por conta e publicação.
      if (ativo) localStorage.setItem(chave, '1'); // Persiste a ação no navegador.
      else localStorage.removeItem(chave); // Remove a ação ao tocar novamente.
      botao.setAttribute('aria-pressed', String(ativo)); // Atualiza o estado visual e acessível.
      const mensagens = acao === 'curtir' ? ['Curtida removida.', 'Publicação curtida.'] : ['Removida dos salvos.', 'Publicação salva neste navegador.']; // Escolhe o retorno de cada ação.
      statusAcoes.textContent = mensagens[Number(ativo)]; // Mostra a confirmação.
    } catch { statusAcoes.textContent = 'Não foi possível guardar esta ação no navegador.'; } // Informa falhas de armazenamento.
  }); // Encerra a configuração da barra.

  const excluirPost = document.createElement('button');
  excluirPost.type = 'button';
  excluirPost.textContent = 'Excluir post';
  excluirPost.hidden = true;
  excluirPost.id = 'comunidade-excluir-post';
  excluirPost.setAttribute('aria-label', 'Excluir post');
  excluirPost.title = 'Excluir post';
  excluirPost.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg>';
  post.querySelector('[data-post-acao="salvar"]').after(excluirPost);
  let autorParaExcluir;
  let revisaoAutoria = 0;

  async function conferirAutoria(item) {
    const revisao = ++revisaoAutoria;
    excluirPost.hidden = exemplos.some(exemplo => exemplo.id === item.id);
    excluirPost.disabled = true;
    excluirPost.title = 'Verificando se este post é seu…';
    autorParaExcluir = undefined;
    if (excluirPost.hidden) return;
    const atual = () => revisao === revisaoAutoria && aberto === item.id && post.open;
    try {
      if (!clienteNoticias) throw Error('A conexão com a conta não carregou.');
      const { data: auth, error } = await clienteNoticias.auth.getUser();
      if (!atual()) return;
      if (error || !auth?.user) throw Error('Entre na conta que publicou este post para excluí-lo.');
      for (let pagina = 0; pagina <= 1000; pagina++) {
        const { data, error } = await clienteNoticias.rpc('minhas_publicacoes', { pagina });
        if (!atual()) return;
        if (error) {
          console.error('Erro na verificação de autoria:', error);
          throw Error('Não foi possível confirmar a autoria. Abra Minha conta → Meus posts e tente atualizar a lista.');
        }
        if ((data || []).some(proprio => proprio.id === item.id)) {
          autorParaExcluir = auth.user.id;
          excluirPost.disabled = false;
          excluirPost.title = 'Excluir post';
          return;
        }
        if (!data || data.length < 24) {
          excluirPost.title = 'Este post foi publicado por outra conta. Só o autor pode excluí-lo.';
          statusAcoes.textContent = 'A conta conectada não é a autora deste post. Mesmo nome não significa a mesma conta.';
          return;
        }
      }
      throw Error('Não foi possível confirmar este post. Use Minha conta → Meus posts.');
    } catch (erro) {
      if (!atual()) return;
      excluirPost.title = erro.message;
      statusAcoes.textContent = erro.message;
    }
  }

  excluirPost.addEventListener('click', async () => {
    const id = aberto;
    const autor = autorParaExcluir;
    if (!id || !autor || excluirPost.disabled || !window.confirm('Excluir este post e seus comentários definitivamente?')) return;
    excluirPost.disabled = true;
    const retorno = pegar('comunidade-post-status');
    retorno.textContent = 'Excluindo post…';
    try {
      const { data: auth } = await clienteNoticias.auth.getUser();
      if (auth?.user?.id !== autor) throw Error('A conta mudou.');
      const { data, error } = await clienteNoticias.rpc('excluir_minha_publicacao', { publicacao: id });
      if (error || data !== id) throw error || Error('Exclusão não autorizada.');
      revisaoAutoria++;
      if (aberto === id) { post.close(); aberto = undefined; publicacaoAtual = undefined; revisaoConversa++; }
      assinaturaFeed = '';
      await carregarFeed();
      aviso.textContent = 'Post excluído.';
    } catch {
      retorno.textContent = 'Não foi possível excluir. Atualize a página e tente novamente.';
    } finally { excluirPost.disabled = false; }
  });
  post.addEventListener('close', () => { revisaoAutoria++; excluirPost.hidden = true; autorParaExcluir = undefined; });

  async function abrirPublicacao(item) { // Abre o post correspondente ao card selecionado.
    prepararAcoes(item); // Sincroniza os controles com a publicação aberta.
    aberto = item.id; // Define o destino dos comentários.
    assinaturaConversa = ''; // Solicita uma conversa nova para este post.
    const exemplo = exemplos.some(registro => registro.id === item.id); // Identifica quando a conversa é ilustrativa.
    pegar('comunidade-post-autor').textContent = item.autor + ' · ' + (exemplo ? 'Exemplo' : formatoData.format(new Date(item.criado_em))); // Mostra autoria e horário.
    renderizarTextoComFontes(pegar('comunidade-post-texto'), item.texto); // Exibe o conteúdo completo.
    const linkMapa = pegar('comunidade-ver-no-mapa'); // Encontra o atalho do ponto marcado.
    linkMapa.hidden = !Number.isFinite(item.latitude) || !Number.isFinite(item.longitude); // Publicações comuns não têm um ponto.
    if (!linkMapa.hidden) linkMapa.href = 'mapa2.html?publicacao=' + encodeURIComponent(item.id); // Abre o marcador pelo ID compartilhado.
    else linkMapa.removeAttribute('href'); // Limpa o destino da conversa anterior.
    definirFoto(pegar('comunidade-post-foto'), item.foto); // Mostra a mídia quando existe.
    pegar('comunidade-post-comentarios').textContent = 'Carregando comentários…'; // Indica que a conversa está sendo buscada.
    pegar('comunidade-post-status').textContent = ''; // Limpa o resultado do último envio.
    comentar.reset(); // Limpa o campo de comentário.
    comentar.style.display = exemplo && !sessao ? 'none' : ''; // Permite comentar nos exemplos com uma conta ativa. // Deixa o formulário disponível nas publicações reais.
    if (exemplo) { // Monta a conversa ilustrativa com elementos seguros.
      const area = pegar('comunidade-post-comentarios'); // Localiza a lista do post.
      area.textContent = 'Publicação de exemplo.'; // Identifica a conversa como demonstração.
      for (const mensagem of [...comentariosExemplo, ...lerComentariosTeste()].filter(registro => registro.publicacao.id === item.id)) { // Seleciona as mensagens deste exemplo.
        criarLinhaTeste(mensagem); // Exibe o comentário de teste salvo ou ilustrativo.
      } // Encerra a lista ilustrativa.
    } // Encerra a preparação do exemplo.
    post.showModal(); // Abre a janela da publicação.
    void conferirAutoria(item);
    await carregarConversa(); // Busca as mensagens que outras contas já enviaram.
  } // Encerra a abertura do post.

  async function carregarFeed() { // Busca o conteúdo compartilhado da visão atual.
    const revisao = ++revisaoFeed; // Identifica a consulta mais recente.
    let dados = []; // Permite montar os exemplos sem uma conexão com o feed.
    let falha = false; // Guarda o estado da consulta.  // Explica como acessar o feed.
    const verPosts = modo === 'publicacoes'; // Escolhe a tabela conforme o modo.
    if (sessao) { // Consulta publicações compartilhadas somente com sessão ativa.
      const leitura = verPosts ? clienteNoticias.from('comunidade_publicacoes').select(colunasPost) // Lê as publicações do feed.
      : clienteNoticias.from('comunidade_comentarios').select(colunasComentario + ',comunidade_publicacoes(' + colunasPost + ')'); // Lê os comentários com seus respectivos posts.
      const { data, error } = await leitura.order('criado_em', { ascending: false }).order('id', { ascending: false }).limit(verPosts ? 20 : 30); // Mostra os registros mais recentes.
      dados = data || []; // Usa os registros compartilhados quando o servidor responde.
      falha = Boolean(error); // Preserva o aviso de erro.
    } // Encerra a consulta autenticada.
    if (revisao !== revisaoFeed) return; // Ignora respostas de uma visão anterior.
    if (!verPosts && dados.length) await completarAutores(dados); // Busca os perfis dos comentários reais.
    if (revisao !== revisaoFeed) return; // Preserva a visão escolhida durante a consulta.
    aviso.textContent = falha ? 'Não foi possível carregar as publicações compartilhadas.' : sessao ? '' : 'Entre para publicar e comentar.'; // Informa como acessar o conteúdo real.
    const data = dados; // O feed público contém somente registros reais.
    if (!falha && sessao && !data.length) aviso.textContent = verPosts ? 'Ainda não há notícias da comunidade.' : 'Ainda não há comentários na comunidade.';
    const assinatura = modo + ':' + JSON.stringify(data.map(item => [item.id, item.autor, item.avatar])); // Detecta mudanças em um feed de registros imutáveis.
    if (assinatura === assinaturaFeed) return; // Evita substituir controles em foco.
    assinaturaFeed = assinatura; // Guarda a seleção já exibida.
    lista.replaceChildren(); // Remove a visualização anterior.
    for (const item of data) { // Monta um card por publicação ou comentário.
      const publicacao = verPosts ? item : item.comunidade_publicacoes || item.publicacao; // Identifica qual post deve abrir.
      if (!publicacao) continue; // Ignora comentários cujo post não estiver disponível.
      const card = document.createElement('button'); // Permite abrir a conversa pelo teclado ou toque.
      card.type = 'button'; // Mantém a ação independente de formulários.
      card.className = 'comunidade-item'; // Reutiliza o visual do feed.
      const autor = verPosts ? document.createElement('strong') : montarAutor(item); // Exibe o perfil nos cards de comentário.
      if (verPosts) autor.textContent = item.autor; // Preserva o nome no card de publicação.
      const texto = document.createElement('span'); // Reserva o espaço da prévia.
      texto.textContent = item.texto; // Exibe a publicação ou o comentário.
      if (verPosts && item.foto) { // Exibe miniaturas apenas na visão de publicações.
        const foto = document.createElement('img'); // Cria a miniatura.
        foto.alt = ''; // O título descreve a publicação.
        definirFoto(foto, item.foto); // Usa a foto já gravada.
        card.append(foto); // Insere a foto no card.
      } // Encerra a montagem da imagem.
      const acao = document.createElement('small'); // Identifica o destino do card.
      acao.textContent = (verPosts ? 'Abrir comentários' : 'Ver publicação') + ' · ' + (item.publicacao ? 'Exemplo' : item.criado_em ? formatoData.format(new Date(item.criado_em)) : 'Exemplo'); // Exibe ação e horário.
      card.append(autor, texto, acao); // Organiza a prévia da interação.
      card.addEventListener('click', () => abrirPublicacao(publicacao)); // Abre o post e sua conversa.
      const entrada = document.createElement('article');
      entrada.className = 'comunidade-entrada';
      entrada.append(card);
      if (Number.isFinite(publicacao.latitude) && Math.abs(publicacao.latitude) <= 90
          && Number.isFinite(publicacao.longitude) && Math.abs(publicacao.longitude) <= 180) {
        const mapa = document.createElement('a');
        mapa.className = 'noticia-link-mapa';
        mapa.href = 'mapa2.html?publicacao=' + encodeURIComponent(publicacao.id);
        mapa.setAttribute('aria-label', 'Ver no mapa o local desta publicação: ' + publicacao.texto.slice(0, 80));
        mapa.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15M15 6v15" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Ver no mapa</span>';
        entrada.append(mapa);
      }
      lista.append(entrada); // Mantém o link do mapa separado do botão da conversa.
    } // Encerra a montagem do feed.
  } // Encerra o carregamento.

  async function prepararFoto(arquivo) { // Reduz o arquivo antes de enviar ao banco.
    if (!arquivo) return null; // Permite publicar somente texto.
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type) || arquivo.size > 12 * 1024 * 1024) throw new Error('Escolha uma imagem JPG, PNG ou WebP de até 12 MB.'); // Limita formatos e entrada.
    const imagem = await createImageBitmap(arquivo); // Lê a imagem selecionada.
    try { // Garante a liberação da imagem decodificada.
      const canvas = document.createElement('canvas'); // Cria uma superfície para reduzir a foto.
      const escala = Math.min(1, 720 / Math.max(imagem.width, imagem.height)); // Limita o lado maior a 720 px.
      canvas.width = Math.max(1, Math.round(imagem.width * escala)); // Preserva a proporção na largura.
      canvas.height = Math.max(1, Math.round(imagem.height * escala)); // Preserva a proporção na altura.
      canvas.getContext('2d').drawImage(imagem, 0, 0, canvas.width, canvas.height); // Redimensiona a foto.
      const foto = canvas.toDataURL('image/jpeg', .72); // Gera um JPEG mais leve.
      if (foto.length > 350000) throw new Error('A imagem ficou muito grande. Escolha outra foto.'); // Respeita o limite do banco.
      return foto; // Devolve a versão comprimida.
    } finally { imagem.close(); } // Libera a memória da foto original.
  } // Encerra o preparo da imagem.

  for (const botao of botoes) { // Liga os modos Notícias e Voz da comunidade.
    botao.addEventListener('click', () => { // Abre a visão selecionada.
      modo = botao.dataset.comunidade; // Define qual lista será consultada.
      botoes.forEach(opcao => opcao.setAttribute('aria-pressed', String(opcao === botao))); // Indica qual visão está ativa.
      lista.replaceChildren(); // Fecha a visão anterior.
      assinaturaFeed = ''; // Permite montar a nova lista.
      aviso.textContent = 'Carregando…'; // Mostra que a pesquisa está em andamento.
      carregarFeed(); // Busca a visão selecionada.
    }); // Encerra o evento do botão.
  } // Encerra a configuração.

  pegar('comunidade-adicionar').addEventListener('click', () => { // Abre o editor de notícia.
    if (!sessao) { window.location.assign('login.html'); return; } // Envia visitantes para o login.
    publicar.reset(); // Começa com os campos vazios.
    pegar('comunidade-criar-status').textContent = ''; // Limpa a mensagem anterior.
    criar.showModal(); // Abre o editor sem sair de Notícias.
  }); // Encerra a abertura.
  pegar('comunidade-cancelar').addEventListener('click', () => criar.close()); // Fecha o editor sem publicar.

  publicar.addEventListener('submit', async evento => { // Cria uma notícia compartilhada.
    evento.preventDefault(); // Evita recarregar a página.
    const texto = pegar('comunidade-publicacao-texto').value.trim(); // Lê o texto solicitado.
    const status = pegar('comunidade-criar-status'); // Localiza a mensagem do editor.
    const botao = publicar.querySelector('[type="submit"]'); // Seleciona o botão de envio.
    if (botao.disabled || !sessao) return; // Exige login e evita envios repetidos.
    if (!texto) { status.textContent = 'Escreva o texto da notícia.'; return; } // Rejeita texto em branco.
    botao.disabled = true; // Bloqueia duplo clique enquanto o pedido está aberto.
    status.textContent = 'Publicando…'; // Informa o andamento.
    try { // Separa o tratamento de imagem do resultado do servidor.
      const foto = await prepararFoto(pegar('comunidade-publicacao-foto').files[0]); // Lê e comprime a foto opcional.
      const { error } = await clienteNoticias.from('comunidade_publicacoes').insert({ texto, foto }); // Grava só os campos editáveis, com autoria definida no banco.
      if (error) { status.textContent = 'Não foi possível publicar. Tente novamente.'; return; } // Mantém os dados para tentar de novo.
      criar.close(); // Fecha o editor após o Supabase aceitar.
      botoes[0].click(); // Volta para Últimas notícias e recarrega a lista.
    } catch (erro) { status.textContent = erro instanceof Error && erro.message.startsWith('Escolha') ? erro.message : 'Não foi possível preparar ou enviar a publicação.'; } // Informa o erro sem perder o texto.
    finally { botao.disabled = false; } // Libera o botão em qualquer resultado.
  }); // Encerra o envio da notícia.

  comentar.addEventListener('submit', async evento => { // Grava um comentário na conversa aberta.
    evento.preventDefault(); // Mantém o post aberto durante o envio.
    const campo = pegar('comunidade-comentario'); // Lê o formulário da conversa.
    const texto = campo.value.trim(); // Remove espaços das pontas.
    const id = aberto; // Mantém o vínculo com o post selecionado no momento do envio.
    const botao = comentar.querySelector('[type="submit"]'); // Seleciona o controle de envio.
    const status = pegar('comunidade-post-status'); // Localiza o feedback do post.
    if (!id || !sessao || botao.disabled) return; // Exige uma conversa, uma conta ativa e um envio por vez.
    if (!texto) { status.textContent = 'Escreva um comentário.'; return; } // Valida espaços em branco.
    botao.disabled = true; // Evita comentários duplicados por clique.
    try { // Protege o envio contra falhas de rede.
      const exemplo = exemplos.find(item => item.id === id); // Identifica se o comentário pertence à demonstração.
      if (exemplo) { // Mantém o teste disponível no navegador.
        const mensagem = { id: crypto.randomUUID(), ...perfilComentario, fotoLocal: true, texto, publicacao: exemplo }; // Registra o comentário com a identidade da sessão.
        localStorage.setItem(chaveComentariosTeste, JSON.stringify([...lerComentariosTeste(), mensagem])); // Salva ao lado dos demais comentários de teste.
        criarLinhaTeste(mensagem); // Exibe o comentário na conversa aberta.
        comentar.reset(); // Limpa o formulário após salvar.
        status.textContent = 'Comentário de teste salvo neste navegador.'; // Confirma onde o teste ficou salvo.
        return; // Finaliza o envio do exemplo.
      } // Encerra o fluxo de demonstração.
      const { data, error } = await clienteNoticias.from('comunidade_comentarios').insert({ publicacao_id: id, texto }).select('id').single(); // Vincula o comentário ao post no Supabase.
      if (error) throw error; // Usa o aviso de falha se o banco rejeitar o pedido.
      meusComentarios.add(data.id); // Vincula o novo comentário à conta que o publicou nesta sessão.
      if (aberto !== id) return; // Evita limpar o formulário de outro post.
      comentar.reset(); // Limpa o campo só depois de salvar.
      status.textContent = 'Comentário publicado.'; // Informa que a mensagem está disponível na conversa.
      await carregarConversa(); // Atualiza a lista deste post.
    } catch { if (aberto === id) status.textContent = 'Não foi possível publicar o comentário.'; } // Preserva o texto em caso de falha.
    finally { botao.disabled = false; } // Libera a próxima tentativa.
  }); // Encerra o envio do comentário.

  post.addEventListener('close', () => { aberto = undefined; carregarFeed(); }); // Atualiza a visão ao fechar a conversa.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) atualizar(); }); // Busca novidades quando a pessoa volta à aba.
  function atualizar() { // Atualiza somente a tela que está sendo usada.
    if (document.hidden || criar.open) return; // Evita consultas com a aba oculta ou durante a escrita.
    if (post.open) carregarConversa(); // Atualiza os comentários da publicação aberta.
    else carregarFeed(); // Atualiza a visão do feed.
  } // Encerra a atualização periódica.
  consultarSessao().catch(() => { sessao = false; }).then(async () => { // Confirma a sessão antes de abrir uma conversa do Mapa.
    atualizar(); // Carrega o feed normalmente.
    const id = new URLSearchParams(location.search).get('publicacao'); // Lê o ID indicado pelo marcador.
    const exemplo = exemplos.find(item => item.id === id); // Permite compartilhar o link de uma demonstração.
    if (exemplo && !post.open && !criar.open) { await abrirPublicacao(exemplo); return; } // Abre o exemplo indicado.
    if (!sessao || !id || !/^[a-f0-9-]{36}$/i.test(id)) return; // Ignora links sem sessão ou com formato inválido.
    const { data } = await clienteNoticias.from('comunidade_publicacoes').select(colunasPost).eq('id', id).maybeSingle(); // Busca a conversa mesmo se estiver fora da primeira página do feed.
    if (data && !post.open && !criar.open) await abrirPublicacao(data); // Abre a conversa indicada sem interromper outra janela.
  }); // Inicia depois de conferir a conta.
  setInterval(atualizar, 15_000); // Busca publicações e comentários de outras contas a cada 15 segundos.
})(); // Encerra a comunidade compartilhada.

/* Exibe setas quando a fileira de filtros excede o espaço disponível. */
for (const faixa of document.querySelectorAll('.filtros-carrossel')) {
  const trilha = faixa.querySelector('.filters'); // Mantém intactos os eventos dos filtros.
  const controles = faixa.querySelector('.filtros-carrossel-controles');
  const [anterior, proximo] = controles.querySelectorAll('button');

  function atualizarControles() {
    const larguraConteudo = trilha.lastElementChild.offsetLeft + trilha.lastElementChild.offsetWidth + 4; // Mede até o último filtro.
    controles.hidden = larguraConteudo <= faixa.clientWidth + 1;
    anterior.disabled = trilha.scrollLeft < 1;
    proximo.disabled = trilha.scrollLeft + trilha.clientWidth >= trilha.scrollWidth - 1;
  }

  function moverTrilha(direcao) {
    const comportamento = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    trilha.scrollBy({ left: direcao * trilha.clientWidth * .75, behavior: comportamento }); // Avança sem perder o contexto.
  }

  anterior.addEventListener('click', () => moverTrilha(-1));
  proximo.addEventListener('click', () => moverTrilha(1));
  trilha.addEventListener('scroll', atualizarControles, { passive: true });
  const observador = new ResizeObserver(atualizarControles); // Recalcula após resize e carregamento das fontes.
  observador.observe(faixa);
  observador.observe(trilha.lastElementChild);
}
