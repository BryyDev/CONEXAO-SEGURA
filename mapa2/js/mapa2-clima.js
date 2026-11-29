// Consulta a previsão atual do Open-Meteo para o centro visível, apenas quando o painel abre.
// A resposta é cacheada por coordenadas arredondadas; mover o mapa cancela/adia
// consultas antigas para não manter resultados de uma região que já saiu da tela.
function configurarClimaMapa(mapa) {
  const painel = document.getElementById('mapa2-clima');
  const temperatura = document.getElementById('mapa2-clima-temperatura');
  const condicao = document.getElementById('mapa2-clima-condicao');
  const detalhes = document.getElementById('mapa2-clima-detalhes');
  const status = document.getElementById('mapa2-clima-status');
  const atualizarBotao = document.getElementById('mapa2-clima-atualizar');
  const cache = new Map();
  let visivel = false;
  let controlador;
  let temporizador;

  function descricaoClima(codigo) {
    // Os códigos são os códigos WMO usados pelo serviço Open-Meteo.
    if (codigo === 0) return 'Céu limpo';
    if (codigo === 1) return 'Predominantemente limpo';
    if (codigo === 2) return 'Parcialmente nublado';
    if (codigo === 3) return 'Nublado';
    if (codigo === 45 || codigo === 48) return 'Neblina';
    if (codigo >= 51 && codigo <= 57) return 'Garoa';
    if (codigo >= 61 && codigo <= 67) return 'Chuva';
    if (codigo >= 71 && codigo <= 77) return 'Neve';
    if (codigo >= 80 && codigo <= 82) return 'Pancadas de chuva';
    if (codigo === 85 || codigo === 86) return 'Pancadas de neve';
    if (codigo === 95 || codigo === 96 || codigo === 99) return 'Trovoadas';
    return 'Condição indisponível';
  }

  function exibir(dados, coordenadas) {
    const atual = dados.current;
    temperatura.textContent = `${Math.round(atual.temperature_2m)} °C`;
    condicao.textContent = descricaoClima(atual.weather_code);
    detalhes.textContent = `Sensação ${Math.round(atual.apparent_temperature)} °C · Umidade ${Math.round(atual.relative_humidity_2m)}% · Chuva ${Number(atual.precipitation).toLocaleString('pt-BR')} mm · Vento ${Math.round(atual.wind_speed_10m)} km/h`;
    status.textContent = `Centro aproximado ${coordenadas[1]}, ${coordenadas[0]} · atualizado ${new Date(atual.time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`;
  }

  async function atualizar(forcar = false) {
    if (!visivel || !mapa) return;
    controlador?.abort();
    const requisicao = new AbortController();
    controlador = requisicao;
    let expirou = false;
    const temporizador = setTimeout(() => {
      expirou = true;
      requisicao.abort();
    }, 12000);
    const centro = mapa.getCenter();
    // Arredondar a posição evita várias requisições quase idênticas durante o pan.
    const coordenadas = [Number(centro.lng.toFixed(2)), Number(centro.lat.toFixed(2))];
    const chave = coordenadas.join(',');
    const guardado = cache.get(chave);
    if (!forcar && guardado && Date.now() - guardado.instante < 10 * 60 * 1000) {
      exibir(guardado.dados, coordenadas);
      return;
    }

    status.textContent = 'Consultando condições atuais…';
    atualizarBotao.disabled = true;
    const parametros = new URLSearchParams({
      latitude: String(coordenadas[1]),
      longitude: String(coordenadas[0]),
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',
      temperature_unit: 'celsius',
      wind_speed_unit: 'kmh',
      timezone: 'auto',
    });
    try {
      const resposta = await fetch(`https://api.open-meteo.com/v1/forecast?${parametros}`, {
        signal: requisicao.signal,
      });
      if (!resposta.ok) throw new Error(`O serviço de clima respondeu HTTP ${resposta.status}.`);
      const dados = await resposta.json();
      if (!dados.current || !Number.isFinite(dados.current.temperature_2m)) {
        throw new Error('O serviço de clima retornou dados inválidos.');
      }
      cache.set(chave, { dados, instante: Date.now() });
      exibir(dados, coordenadas);
    } catch (erro) {
      if (erro.name === 'AbortError' && !expirou) return;
      console.error('Erro ao consultar o clima:', erro);
      status.textContent = 'Não foi possível carregar o clima agora. Confira a conexão e tente atualizar.';
    } finally {
      clearTimeout(temporizador);
      if (controlador === requisicao) atualizarBotao.disabled = false;
    }
  }

  function definirVisivel(valor) {
    visivel = Boolean(valor);
    painel.hidden = !visivel;
    if (visivel) atualizar();
    else {
      clearTimeout(temporizador);
      controlador?.abort();
    }
  }

  atualizarBotao.addEventListener('click', () => atualizar(true));
  mapa.on('moveend', () => {
    if (!visivel) return;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => atualizar(), 500);
  });

  return { definirVisivel };
}
