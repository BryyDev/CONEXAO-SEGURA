(() => {
    const secao = document.querySelector('.papeis-projeto');
    if (!secao) return;
    const lista = secao.querySelector('.papeis-lista');
    const cartoes = [...secao.querySelectorAll('.papeis-cartao')];
    const indicadores = [...secao.querySelectorAll('[data-papeis-indice]')];
    const mobile = window.matchMedia('(max-width: 760px)');
    const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
    let atual = 1;
    let quadro;
    function destacar(indice) {
        atual = indice;
        cartoes.forEach((cartao, i) => cartao.classList.toggle('is-current', i === indice));
        indicadores.forEach((botao, i) => botao.setAttribute('aria-pressed', String(i === indice)));
    }
    function selecionar(indice, animar = true) {
        indice = (indice + cartoes.length) % cartoes.length;
        destacar(indice);
        if (mobile.matches) {
            const cartao = cartoes[indice];
            lista.scrollTo({ left: lista.scrollLeft + cartao.getBoundingClientRect().left - lista.getBoundingClientRect().left - (lista.clientWidth - cartao.offsetWidth) / 2,
                behavior: animar && !movimentoReduzido.matches ? 'smooth' : 'auto' });
        }
    }
    cartoes.forEach((cartao, indice) => {
        const botao = cartao.querySelector('.papeis-abrir');
        botao.addEventListener('click', () => {
            const abrir = botao.getAttribute('aria-expanded') !== 'true';
            cartoes.forEach(item => {
                const controle = item.querySelector('.papeis-abrir');
                const expandido = item === cartao && abrir;
                controle.setAttribute('aria-expanded', String(expandido));
                const resumo = document.getElementById(controle.getAttribute('aria-controls'));
                resumo.getAnimations().forEach(animacao => animacao.cancel());
                resumo.hidden = !expandido;
                if (expandido && !movimentoReduzido.matches) {
                    resumo.animate([
                        { opacity: 0, height: '0px', transform: 'translateY(-8px)' },
                        { opacity: 1, height: resumo.scrollHeight + 'px', transform: 'translateY(0)' }
                    ], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
                }
            });
            selecionar(indice);
        });
    });
    indicadores.forEach((botao, indice) => botao.addEventListener('click', () => selecionar(indice)));
    secao.querySelectorAll('[data-papeis-direcao]').forEach(botao => {
        botao.addEventListener('click', () => selecionar(atual + Number(botao.dataset.papeisDirecao)));
    });
    lista.addEventListener('keydown', evento => {
        if (evento.target !== lista || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(evento.key)) return;
        evento.preventDefault();
        selecionar(evento.key === 'Home' ? 0 : evento.key === 'End' ? cartoes.length - 1 : atual + (evento.key === 'ArrowRight' ? 1 : -1));
    });
    lista.addEventListener('scroll', () => {
        if (!mobile.matches) return;
        cancelAnimationFrame(quadro);
        quadro = requestAnimationFrame(() => {
            const centro = lista.getBoundingClientRect().left + lista.clientWidth / 2;
            let perto = 0, distancia = Infinity;
            cartoes.forEach((cartao, i) => {
                const caixa = cartao.getBoundingClientRect();
                const valor = Math.abs(caixa.left + caixa.width / 2 - centro);
                if (valor < distancia) { perto = i; distancia = valor; }
            });
            destacar(perto);
        });
    }, { passive: true });
    mobile.addEventListener('change', () => selecionar(atual, false));
    selecionar(atual, false);
})();
