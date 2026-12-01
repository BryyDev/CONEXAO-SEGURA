// Busca manchetes públicas no GDELT para cidades paulistas.
// As manchetes são links de terceiros, não alertas oficiais nem conteúdo verificado pelo mapa.
async function buscarNoticiasEstado({ signal } = {}) {
  const cidades = [
    '"São Paulo"', 'Campinas', 'Santos', 'Guarulhos', '"São Bernardo do Campo"',
    'Sorocaba', '"Ribeirão Preto"', 'Bauru', 'Franca', 'Marília',
    '"Presidente Prudente"', '"São José do Rio Preto"', 'Piracicaba', 'Jundiaí',
    'Taubaté', 'Araçatuba', 'Araraquara', 'Caraguatatuba',
    '"São José dos Campos"', '"Mogi das Cruzes"', 'Barueri', 'Osasco',
  ];
  const consulta = `(${cidades.join(' OR ')}) sourcelang:por sourcecountry:BR`;
  const parametros = new URLSearchParams({
    query: consulta,
    mode: 'ArtList',
    format: 'json',
    maxrecords: '20',
    timespan: '7d',
    sort: 'DateDesc',
  });
  const resposta = await fetch(`https://api.gdeltproject.org/api/v2/doc/doc?${parametros}`, { signal });
  if (!resposta.ok) throw new Error(`O serviço de notícias respondeu HTTP ${resposta.status}.`);
  const dados = await resposta.json();
  if (!Array.isArray(dados.articles)) throw new Error('O serviço de notícias retornou dados inválidos.');

  return dados.articles.flatMap(artigo => {
    // Descarta respostas incompletas e links não HTTPS antes de exibi-los como manchetes.
    if (typeof artigo.title !== 'string' || typeof artigo.url !== 'string') return [];
    let url;
    try {
      url = new URL(artigo.url);
    } catch {
      return [];
    }
    if (url.protocol !== 'https:') return [];
    return [{
      titulo: artigo.title,
      imagem: typeof artigo.socialimage === "string" && /^https:\/\//i.test(artigo.socialimage) ? artigo.socialimage : "", // Usa a capa HTTPS da publicação.
      url: url.href,
      fonte: typeof artigo.domain === 'string' ? artigo.domain : url.hostname,
      data: typeof artigo.seendate === 'string' ? artigo.seendate : '',
    }];
  });
}
