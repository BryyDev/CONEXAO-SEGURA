(() => {
  const ferramentas = [
    ['Planejar rota', 'Informe partida e destino e confira a estimativa e os limites dos dados.', 'rotas'],
    ['Alertas da comunidade', 'Consulte relatos e avisos próximos, conferindo data e origem.', 'alertas'],
    ['Adicionar notícia', 'Compartilhe uma informação com foto e ponto no mapa.', 'reportar'],
    ['Compartilhar mapa', 'Abra o mapa e compartilhe o link da região que estiver consultando.', 'compartilhar'],
    ['Pontos de apoio', 'Consulte serviços cadastrados. Confirme os horários antes de ir.', 'apoio'],
    ['Contato de emergência', 'Configure os e-mails usados nos avisos de desvio de rota.', 'contato-emergencia'],
  ];
  const lista = document.getElementById('tools');
  for (const [titulo, descricao, acao] of ferramentas) {
    const link = document.createElement('a');
    link.className = 'tool';
    link.href = 'mapa2.html?acao=' + acao;
    const h = document.createElement('h3'); h.textContent = titulo;
    const p = document.createElement('p'); p.textContent = descricao;
    const abrir = document.createElement('span'); abrir.className = 'open'; abrir.textContent = 'Abrir →';
    link.append(h, p, abrir); lista.append(link);
  }
})();
