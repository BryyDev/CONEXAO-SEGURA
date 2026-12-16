/* Prepara a mensagem e permite abrir o e-mail quando houver um canal configurado. */
(() => {
    'use strict';

    const formulario = document.querySelector('#contato-formulario');
    if (!formulario) return;

    const status = document.querySelector('#contato-status');
    const mensagem = formulario.elements.namedItem('mensagem');
    const contagem = document.querySelector('#contato-contagem');
    const botaoEmail = document.querySelector('#contato-abrir-email');
    const previa = document.querySelector('#contato-previa');
    const textoPrevia = document.querySelector('#contato-texto-previa');
    const emailEquipe = formulario.dataset.emailEquipe.trim();
    const emailConfigurado = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailEquipe);

    if (emailConfigurado) {
        const link = document.querySelector('#contato-email-link');
        link.textContent = emailEquipe;
        link.href = `mailto:${emailEquipe}`;
        link.hidden = false;
        document.querySelector('#contato-email-pendente').hidden = true;
        document.querySelector('#contato-configuracao').hidden = true;
        botaoEmail.hidden = false;
    }

    formulario.addEventListener('input', evento => {
        evento.target.setCustomValidity?.('');
        contagem.textContent = `${mensagem.value.length}/3000 caracteres`;
        previa.hidden = true;
        status.textContent = '';
    });

    function prepararMensagem() {
        for (const nome of ['nome', 'email', 'mensagem']) {
            const campo = formulario.elements.namedItem(nome);
            campo.value = campo.value.trim();
        }
        contagem.textContent = `${mensagem.value.length}/3000 caracteres`;
        mensagem.setCustomValidity(mensagem.value.length < 10 ? 'Escreva uma mensagem com pelo menos 10 caracteres.' : '');
        if (!formulario.reportValidity()) return null;

        const dados = new FormData(formulario);
        return {
            assunto: `[Conexão Segura] ${dados.get('assunto')}`,
            texto: [
                `Nome: ${dados.get('nome')}`,
                `E-mail para resposta: ${dados.get('email')}`,
                `Assunto: ${dados.get('assunto')}`,
                '',
                dados.get('mensagem'),
            ].join('\n'),
        };
    }

    botaoEmail.addEventListener('click', () => {
        const preparada = prepararMensagem();
        if (!preparada) return;
        if (!emailConfigurado) {
            status.textContent = 'O e-mail da equipe ainda não foi definido. Você pode copiar sua mensagem.';
            return;
        }

        const destino = `mailto:${emailEquipe}?subject=${encodeURIComponent(preparada.assunto)}&body=${encodeURIComponent(preparada.texto)}`;
        window.location.assign(destino);
        status.textContent = 'Confira a mensagem no seu aplicativo de e-mail e conclua o envio por lá. Se ele não abrir, use “Copiar mensagem”.';
    });

    formulario.addEventListener('submit', async evento => {
        evento.preventDefault();
        const preparada = prepararMensagem();
        if (!preparada) return;

        try {
            await navigator.clipboard.writeText(preparada.texto);
            status.textContent = 'Mensagem copiada. O texto está pronto para compartilhar.';
        } catch {
            textoPrevia.value = preparada.texto;
            previa.hidden = false;
            textoPrevia.focus();
            textoPrevia.select();
            status.textContent = 'Não foi possível copiar automaticamente. O texto está selecionado abaixo para você copiar.';
        }
    });
})();
