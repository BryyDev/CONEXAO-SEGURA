/* A API escolhe o autor pela sessão autenticada; a tela não envia IDs de usuários. */
(() => {
  const painel = document.getElementById('meus-posts');
  const lista = document.getElementById('meus-posts-lista');
  const status = document.getElementById('meus-posts-status');
  const mais = document.getElementById('meus-posts-mais');
  const atualizar = document.getElementById('meus-posts-atualizar');
  if (!painel) return;
  let pagina = 0, revisao = 0, carregando = false, conta;
  const ids = new Set();
  const cliente = typeof clienteConta !== 'undefined' ? clienteConta : null;
  const datas = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

  async function carregar(reiniciar = false) {
    if (carregando && !reiniciar) return;
    const versao = ++revisao;
    carregando = true;
    if (reiniciar) { pagina = 0; ids.clear(); lista.replaceChildren(); }
    mais.hidden = true;
    status.textContent = 'Carregando seus posts…';
    try {
      if (!cliente) throw Error('Cliente indisponível');
      const { data: auth, error: erroAuth } = await cliente.auth.getUser();
      if (versao !== revisao) return;
      if (erroAuth || !auth?.user) {
        conta = undefined; lista.replaceChildren(); ids.clear();
        status.textContent = 'Entre na sua conta para ver seus posts.';
        return;
      }
      conta = auth.user.id;
      const { data, error } = await cliente.rpc('minhas_publicacoes', { pagina });
      if (versao !== revisao) return;
      if (error) throw error;
      for (const item of data || []) {
        if (ids.has(item.id)) continue;
        ids.add(item.id);
        const card = document.createElement('article');
        card.className = 'meu-post';
        const dataPost = document.createElement('time');
        dataPost.dateTime = item.criado_em;
        dataPost.textContent = datas.format(new Date(item.criado_em));
        card.append(dataPost);
        if (/^data:image\/(jpeg|png|webp);base64,/.test(item.foto || '')) {
          const foto = document.createElement('img');
          foto.src = item.foto; foto.alt = 'Foto do seu post'; foto.loading = 'lazy';
          card.append(foto);
        }
        const texto = document.createElement('p'); texto.textContent = item.texto;
        const abrir = document.createElement('a');
        abrir.href = 'noticias.html?publicacao=' + encodeURIComponent(item.id);
        abrir.textContent = 'Ver publicação';
        const excluir = document.createElement('button');
        excluir.type = 'button'; excluir.textContent = 'Excluir post';
        const autorDaTela = conta;
        excluir.addEventListener('click', async () => {
          if (excluir.disabled || !window.confirm('Excluir este post? A publicação e seus comentários serão removidos definitivamente.')) return;
          excluir.disabled = true;
          try {
            const { data: atual } = await cliente.auth.getUser();
            if (atual?.user?.id !== autorDaTela) throw Error('A conta mudou');
            const { data: removido, error } = await cliente.rpc('excluir_minha_publicacao', { publicacao: item.id });
            if (error || removido !== item.id) throw error || Error('Exclusão não autorizada');
            await carregar(true);
            status.textContent = 'Post excluído.' + (ids.size ? '' : ' Você ainda não tem publicações.');
          } catch (erro) {
            console.error('Falha ao excluir publicação:', erro);
            status.textContent = 'Não foi possível excluir o post. Atualize a lista e tente novamente.';
          } finally { excluir.disabled = false; }
        });
        card.append(texto, abrir, excluir); lista.append(card);
      }
      mais.hidden = (data || []).length < 24;
      status.textContent = ids.size ? 'Somente as publicações da sua conta aparecem nesta área.' : 'Você ainda não publicou nenhum post.';
      pagina++;
    } catch (erro) {
      if (versao === revisao) {
        console.error('Falha ao carregar Meus posts:', erro);
        status.textContent = 'Não foi possível carregar seus posts. Tente atualizar a lista.';
      }
    } finally { if (versao === revisao) carregando = false; }
  }
  painel.addEventListener('toggle', () => { if (painel.open) void carregar(true); });
  atualizar.addEventListener('click', () => void carregar(true));
  mais.addEventListener('click', () => void carregar());
  cliente?.auth.onAuthStateChange(() => {
    revisao++; carregando = false; conta = undefined; ids.clear(); lista.replaceChildren(); mais.hidden = true;
    status.textContent = 'Abra ou atualize a lista para ver seus posts.';
    if (painel.open) setTimeout(() => void carregar(true), 0);
  });
})();
