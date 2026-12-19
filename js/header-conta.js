/* Compartilha a sessão e os controles de conta dos cabeçalhos. */
window.clienteCabecalho = window.supabase?.createClient( // Usa o mesmo projeto da tela de login.
  'https://mtbxxnunuwbmkzfzwnjy.supabase.co', // Endereço do projeto.
  'sb_publishable_3wUv8rwr5d_V3Ios-5i_IA_NbR5fBJp', // Chave pública usada no navegador.
  { auth: { flowType: 'pkce', detectSessionInUrl: false } }, // Deixa o retorno do Google a cargo da tela de login.
); // Encerra a configuração.

(function () { // Isola o estado dos controles.
  const auth = window.clienteCabecalho?.auth; // Obtém os métodos de autenticação.
  const acao = document.querySelector('[data-conta-acao]'); // Localiza Entrar ou Sair.
  const perfil = document.querySelector('header .icone-conta, header .mapa2-conta'); // Localiza o atalho de perfil quando existe.
  if (!auth || !acao) return; // Mantém os links de login disponíveis se a biblioteca falhar.
  const linkEntrar = acao.dataset.contaAcao; // Preserva o endereço de login.
  const linkPerfil = perfil?.href; // Preserva o endereço de Minha conta.
  const avatar = perfil?.querySelector('.mapa2-avatar') || perfil; // Mantém a moldura do mapa.
  const nomeMapa = perfil?.querySelector('.mapa2-nome-conta'); // Identifica o texto do mapa.
  const iconeOriginal = Array.from(avatar?.childNodes || []); // Guarda o ícone para recuperar após a saída.
  let usuario; // Mantém o estado da sessão.
  let saindo = false; // Evita pedidos repetidos.

  function atualizar(sessao) { // Ajusta a interface à sessão atual.
    usuario = sessao?.user; // Lê os dados da conta.
    acao.textContent = usuario ? 'Sair' : 'Entrar'; // Exibe a ação correspondente.
    if (acao.tagName === 'A') { // Preserva um link real para visitantes.
      if (usuario) { acao.removeAttribute('href'); acao.setAttribute('role', 'button'); acao.tabIndex = 0; } // Dá semântica e foco à ação de sair.
      else { acao.href = linkEntrar; acao.removeAttribute('role'); acao.removeAttribute('tabindex'); } // Recupera a navegação padrão.
    } // Encerra a atualização do link.
    if (!perfil) return; // Termos usa apenas a ação de sessão.
    perfil.href = usuario ? linkPerfil : linkEntrar; // Direciona visitantes ao login.
    perfil.setAttribute('aria-label', usuario ? 'Minha conta' : 'Entrar'); // Atualiza o rótulo acessível.
    avatar.replaceChildren(...iconeOriginal); // Recupera o ícone antes de carregar a foto.
    const dados = usuario?.user_metadata || {}; // Lê os dados de exibição da conta.
    const nome = [dados.nome, dados.full_name, dados.name].find(valor => typeof valor === 'string' && valor.trim()); // Busca o nome disponível.
    if (nomeMapa) nomeMapa.textContent = usuario && nome ? 'Olá, ' + nome.trim().split(/\s+/)[0] : usuario ? 'Minha conta' : 'Visitante'; // Atualiza o texto do mapa.
    if (!usuario) return; // Visitantes usam o ícone padrão.
    let personalizada; // Guarda a foto salva neste navegador.
    try { personalizada = localStorage.getItem('conexao-segura:foto-perfil:' + usuario.id); } catch {} // Permite usar Google sem armazenamento local.
    const google = dados.avatar_url || dados.picture || ''; // Obtém o retrato da conta Google.
    const endereco = /^data:image\/(?:jpeg|png|webp);base64,/.test(personalizada || '') ? personalizada // Prioriza a foto de Minha conta.
      : /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\//i.test(google) ? google : ''; // Limita as imagens externas ao Google.
    if (!endereco) return; // Mantém o ícone se a foto não estiver disponível.
    const id = usuario.id; // Impede que uma foto antiga substitua a conta atual.
    const imagem = document.createElement('img'); // Cria o retrato sem inserir HTML externo.
    imagem.className = 'foto-conta'; // Reutiliza os estilos de Notícias.
    imagem.alt = ''; // O link já anuncia a ação.
    imagem.referrerPolicy = 'no-referrer'; // Omite a origem ao carregar a foto.
    if (avatar === perfil) Object.assign(imagem.style, { width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }); // Encaixa a foto nos ícones comuns.
    imagem.addEventListener('load', () => { if (usuario?.id === id) avatar.replaceChildren(imagem); }, { once: true }); // Só exibe imagens carregadas.
    imagem.src = endereco; // Carrega a foto.
  } // Encerra a atualização.

  auth.onAuthStateChange((evento, sessao) => { // Escuta a sessão inicial e alterações entre abas.
    const tinhaConta = Boolean(usuario); // Lembra se havia dados privados renderizados na página.
    if (usuario?.id && sessao?.user?.id && usuario.id !== sessao.user.id) { window.location.reload(); return; }
    atualizar(sessao); // Reflete o estado atual no cabeçalho.
    if (evento === 'SIGNED_OUT' && tinhaConta && !saindo) window.location.reload(); // Limpa a interface se outra aba encerrou a sessão.
  }); // Encerra a escuta.

  acao.addEventListener('click', async evento => { // Encaminha visitantes ao login ou encerra a sessão atual.
    if (!usuario && !saindo) { if (acao.tagName === 'BUTTON') window.location.assign(linkEntrar); return; } // Preserva Entrar como link nas demais páginas.
    evento.preventDefault(); // Bloqueia a navegação durante a saída.
    if (saindo) return; // Ignora cliques adicionais.
    saindo = true; // Marca o pedido em andamento.
    acao.textContent = 'Saindo…'; // Dá retorno durante o pedido.
    try { // Trata falhas do serviço.
      const { error } = await auth.signOut({ scope: 'local' }); // Encerra a sessão deste navegador.
      if (error) throw error; // Exibe a falha sem fingir que saiu.
      window.location.reload(); // Limpa os dados da conta e mantém a página atual.
    } catch { // Recupera a ação caso a saída falhe.
      saindo = false; // Permite tentar novamente.
      acao.textContent = 'Sair'; // Restaura o rótulo.
      window.alert('Não foi possível sair. Tente novamente.'); // Informa o que ocorreu.
    } // Encerra o tratamento da saída.
  }); // Encerra a ação.
  acao.addEventListener('keydown', evento => { // Habilita teclado enquanto o link atua como botão.
    if (acao.tagName !== 'A' || !usuario || ![' ', 'Enter'].includes(evento.key)) return; // Preserva as teclas padrão de Entrar.
    evento.preventDefault(); // Evita rolar a página ao pressionar Espaço.
    acao.click(); // Usa a mesma ação do clique.
  }); // Encerra a configuração do teclado.
})(); // Ativa o cabeçalho da página.
