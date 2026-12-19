(() => {
    const form = document.querySelector('form');
    const email = document.getElementById('email');
    const status = document.getElementById('status-recuperacao');
    const botao = form.querySelector('button[type="submit"]');
    const cliente = window.supabase?.createClient(
        'https://mtbxxnunuwbmkzfzwnjy.supabase.co',
        'sb_publishable_3wUv8rwr5d_V3Ios-5i_IA_NbR5fBJp',
        { auth: { flowType: 'pkce', detectSessionInUrl: false } },
    );
    form.addEventListener('submit', async evento => {
        evento.preventDefault();
        if (!form.reportValidity()) return;
        botao.disabled = true;
        status.textContent = 'Solicitando recuperação…';
        try {
            if (!cliente) throw new Error();
            const { error } = await cliente.auth.resetPasswordForEmail(email.value.trim(), {
                redirectTo: new URL('password.html', window.location.href).href,
            });
            status.textContent = error
                ? 'Não foi possível solicitar o link. Aguarde um pouco e tente novamente.'
                : 'Se houver uma conta com este e-mail, você receberá um link. Abra-o neste navegador e confira também o spam.';
        } catch {
            status.textContent = 'Não foi possível conectar. Tente novamente.';
        } finally { botao.disabled = false; }
    });
})();
