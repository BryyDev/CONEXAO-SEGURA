(async () => {
    const status = document.getElementById('status-senha');
    const campos = document.getElementById('campos-senha');
    const form = document.querySelector('form');
    const senha = document.getElementById('nova-senha');
    const confirmar = document.getElementById('confirmar-senha');
    const url = new URL(window.location.href);
    const codigo = url.searchParams.get('code');
    const hash = new URLSearchParams(url.hash.slice(1));
    // Remove credenciais da barra e do histórico antes de qualquer navegação.
    window.history.replaceState(null, '', url.pathname);
    let cliente;
    let pronto = false;
    try {
        cliente = window.supabase?.createClient(
            'https://mtbxxnunuwbmkzfzwnjy.supabase.co',
            'sb_publishable_3wUv8rwr5d_V3Ios-5i_IA_NbR5fBJp',
            { auth: { flowType: 'pkce', detectSessionInUrl: false } },
        );
        if (!cliente || url.searchParams.has('error') || hash.has('error')) throw new Error();
        let resultado;
        if (codigo) resultado = await cliente.auth.exchangeCodeForSession(codigo);
        else if (hash.get('type') === 'recovery' && hash.get('access_token') && hash.get('refresh_token')) {
            resultado = await cliente.auth.setSession({ access_token: hash.get('access_token'), refresh_token: hash.get('refresh_token') });
        }
        if (!resultado || resultado.error || !resultado.data?.session) throw new Error();
        const { data, error } = await cliente.auth.getUser();
        if (error || !data?.user) throw new Error();
        pronto = true;
        campos.disabled = false;
        status.textContent = 'Escolha uma senha com pelo menos 8 caracteres.';
    } catch {
        status.textContent = 'Link inválido ou expirado. Solicite outro link e abra-o no mesmo navegador usado na solicitação.';
    }
    confirmar.addEventListener('input', () => confirmar.setCustomValidity(''));
    form.addEventListener('submit', async evento => {
        evento.preventDefault();
        if (!pronto) return;
        confirmar.setCustomValidity(senha.value === confirmar.value ? '' : 'As senhas não coincidem.');
        if (!form.reportValidity()) return;
        campos.disabled = true;
        status.textContent = 'Salvando nova senha…';
        try {
            const { error } = await cliente.auth.updateUser({ password: senha.value });
            if (error) throw new Error();
            pronto = false;
            form.reset();
            status.textContent = 'Senha atualizada. Você já pode voltar ao login.';
        } catch {
            status.textContent = 'Não foi possível atualizar a senha. Tente novamente ou solicite outro link.';
            campos.disabled = false;
        }
    });
})();
