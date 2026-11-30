// Compara alternativas com as contagens históricas agregadas disponíveis.
// O resultado só muda a rota quando há cobertura suficiente; menos registros não garantem
// que um trecho seja seguro, e a estimativa não representa trânsito ou risco em tempo real.
function avaliarRotasPorZonas(rotas, dados) {
  const celulas = dados?.celulas;
  if (!Array.isArray(celulas) || celulas.length === 0) {
    return {
      rota: rotas[0],
      mensagem: 'Não há dados históricos de zonas disponíveis; mantivemos a rota sugerida.',
    };
  }

  // Grade aproximada em graus acelera a busca; a decisão final ainda testa o polígono H3.
  const tamanhoGrade = 0.015;
  const grade = new Map();
  const chaveGrade = (x, y) => `${x}:${y}`;
  celulas.forEach(celula => {
    const coordenadas = celula?.[1];
    const anel = Array.isArray(coordenadas?.[0]?.[0]) ? coordenadas[0] : coordenadas;
    const contagem = Number(celula?.[2]?.todos_todos);
    if (!Array.isArray(anel) || anel.length < 4 || !Number.isFinite(contagem)) return;
    const longitudes = anel.map(ponto => ponto[0]);
    const latitudes = anel.map(ponto => ponto[1]);
    const limites = {
      minX: Math.min(...longitudes),
      maxX: Math.max(...longitudes),
      minY: Math.min(...latitudes),
      maxY: Math.max(...latitudes),
    };
    for (let x = Math.floor(limites.minX / tamanhoGrade); x <= Math.floor(limites.maxX / tamanhoGrade); x++) {
      for (let y = Math.floor(limites.minY / tamanhoGrade); y <= Math.floor(limites.maxY / tamanhoGrade); y++) {
        const chave = chaveGrade(x, y);
        if (!grade.has(chave)) grade.set(chave, []);
        grade.get(chave).push({ anel, contagem, limites });
      }
    }
  });

  function dentroDoPoligono(ponto, anel) {
    const [longitude, latitude] = ponto;
    let dentro = false;
    for (let atual = 0, anterior = anel.length - 1; atual < anel.length; anterior = atual++) {
      const [x1, y1] = anel[atual];
      const [x2, y2] = anel[anterior];
      const cruza = (y1 > latitude) !== (y2 > latitude) &&
        longitude < ((x2 - x1) * (latitude - y1)) / (y2 - y1) + x1;
      if (cruza) dentro = !dentro;
    }
    return dentro;
  }

  function distanciaMetros(a, b) {
    const rad = Math.PI / 180;
    const dLat = (b[1] - a[1]) * rad;
    const dLng = (b[0] - a[0]) * rad;
    const h = Math.sin(dLat / 2) ** 2 +
      Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLng / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function amostrar(coordenadas) {
    // Compara pontos ao longo de cada rota em intervalos de aproximadamente 250 metros.
    const amostras = [];
    for (let indice = 1; indice < coordenadas.length; indice++) {
      const inicio = coordenadas[indice - 1];
      const fim = coordenadas[indice];
      const passos = Math.max(1, Math.ceil(distanciaMetros(inicio, fim) / 250));
      for (let passo = 0; passo < passos; passo++) {
        const fracao = passo / passos;
        amostras.push([
          inicio[0] + (fim[0] - inicio[0]) * fracao,
          inicio[1] + (fim[1] - inicio[1]) * fracao,
        ]);
      }
    }
    if (coordenadas.length) amostras.push(coordenadas[coordenadas.length - 1]);
    return amostras;
  }

  const avaliadas = rotas.map(rota => {
    const amostras = amostrar(rota.geometry.coordinates);
    let total = 0;
    let cobertura = 0;
    for (const ponto of amostras) {
      const chave = chaveGrade(
        Math.floor(ponto[0] / tamanhoGrade),
        Math.floor(ponto[1] / tamanhoGrade),
      );
      const candidatas = grade.get(chave) || [];
      const celula = candidatas.find(item =>
        ponto[0] >= item.limites.minX && ponto[0] <= item.limites.maxX &&
        ponto[1] >= item.limites.minY && ponto[1] <= item.limites.maxY &&
        dentroDoPoligono(ponto, item.anel));
      if (celula) {
        cobertura++;
        total += celula.contagem;
      }
    }
    return { rota, cobertura: amostras.length ? cobertura / amostras.length : 0, media: cobertura ? total / cobertura : Infinity };
  });

  const comparaveis = avaliadas.filter(item => item.cobertura >= 0.5 && Number.isFinite(item.media));
  if (rotas.length < 2) {
    return {
      rota: rotas[0],
      mensagem: 'O serviço encontrou apenas uma rota. Não foi possível comparar alternativas por zona; os dados históricos não indicam segurança.',
    };
  }
  if (comparaveis.length < 2) {
    const cobertura = Math.round(Math.max(...avaliadas.map(item => item.cobertura)) * 100);
    return {
      rota: rotas[0],
      mensagem: `Cobertura insuficiente de ocorrências nas alternativas (máximo ${cobertura}%). Mantivemos a rota sugerida; ausência de registro não significa segurança.`,
    };
  }

  comparaveis.sort((a, b) => a.media - b.media);
  const escolhida = comparaveis[0];
  return {
    rota: escolhida.rota,
    mensagem: `Estimativa histórica por zonas: menor contagem média entre as alternativas (${Math.round(escolhida.cobertura * 100)}% de cobertura). Não é uma previsão, não inclui trânsito ao vivo e não garante segurança.`,
  };
}
