const formulario = document.querySelector('form'); // Seleciona o formulário de entrada.
const email = document.getElementById('email'); // Identifica o campo de e-mail.
const lembrar = document.getElementById('lembrar'); // Identifica se o visitante quer relembrar o e-mail.
const chaveEmail = 'conexao-segura:login-email'; // Nome do registro local, que contém somente o e-mail.

try {
    const salvo = localStorage.getItem(chaveEmail); // Recupera o endereço lembrado neste navegador.
    if (salvo) {
        email.value = salvo; // Preenche o campo sem recuperar senha.
        lembrar.checked = true; // Indica que o e-mail está sendo lembrado.
    }
} catch {
    // O formulário também funciona quando o navegador bloqueia o armazenamento.
}

formulario.addEventListener('submit', async evento => {
    evento.preventDefault();
    const botao = formulario.querySelector('button[type="submit"]');
    const senha = document.getElementById('password');
    botao.disabled = botaoGoogle.disabled = true;
    mostrarStatusGoogle('Entrando…');
    try {
        if (!clienteGoogle) throw new Error();
        const { data, error } = await clienteGoogle.auth.signInWithPassword({
            email: email.value.trim(), password: senha.value,
        });
        if (error || !data?.session) {
            mostrarStatusGoogle(error?.code === 'email_not_confirmed'
                ? 'Confirme seu e-mail antes de entrar.'
                : 'Não foi possível entrar. Confira e-mail e senha ou use o login com Google.');
            return;
        }
        try {
            if (lembrar.checked) localStorage.setItem(chaveEmail, email.value.trim());
            else localStorage.removeItem(chaveEmail);
        } catch { /* Lembrar o e-mail é opcional. */ }
        senha.value = '';
        window.location.replace(formulario.action);
    } catch {
        mostrarStatusGoogle('Não foi possível conectar. Tente novamente.');
    } finally {
        botao.disabled = botaoGoogle.disabled = false;
    }
});

const botaoGoogle = document.querySelector('.entrar-google');
const statusGoogle = document.getElementById('status-login-google');
const retornoGoogle = new URL('login.html', window.location.href); // Mesmo endereço de origem, sem parâmetros.
const clienteGoogle = window.supabase?.createClient(
    'https://mtbxxnunuwbmkzfzwnjy.supabase.co',
    'sb_publishable_3wUv8rwr5d_V3Ios-5i_IA_NbR5fBJp',
    { auth: { flowType: 'pkce', detectSessionInUrl: false } },
);

function mostrarStatusGoogle(mensagem) {
    statusGoogle.textContent = mensagem;
    statusGoogle.hidden = false;
}

botaoGoogle.addEventListener('click', async () => {
    botaoGoogle.disabled = true;
    mostrarStatusGoogle('Abrindo o login do Google…');
    try {
        if (!clienteGoogle) throw new Error();
        const { error } = await clienteGoogle.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: retornoGoogle.href },
        });
        if (!error) return; // O Supabase redireciona o navegador para o Google.
    } catch {
        // Mostra a mesma mensagem se a biblioteca ou a conexão falhar.
    }
    mostrarStatusGoogle('Não foi possível abrir o Google. Tente novamente.');
    botaoGoogle.disabled = false;
});

async function concluirLoginGoogle() {
    const urlAtual = new URL(window.location.href);
    const codigo = urlAtual.searchParams.get('code');
    const fragmento = new URLSearchParams(urlAtual.hash.slice(1));
    if (!codigo && !urlAtual.searchParams.has('error') && !fragmento.has('error')) return;

    botaoGoogle.disabled = true;
    window.history.replaceState(window.history.state, '', retornoGoogle.href); // Limpa o código ou erro da URL.
    mostrarStatusGoogle('Verificando o login do Google…');

    try {
        if (codigo && clienteGoogle) {
            const { data, error } = await clienteGoogle.auth.exchangeCodeForSession(codigo);
            if (!error && data.session) {
                window.location.replace(formulario.action); // Abre Notícias só depois de obter a sessão.
                return;
            }
        }
    } catch {
        // Permite reiniciar o login quando a troca do código falhar.
    }
    mostrarStatusGoogle('Não foi possível concluir o login com Google. Tente novamente.');
    botaoGoogle.disabled = false;
}

concluirLoginGoogle();
