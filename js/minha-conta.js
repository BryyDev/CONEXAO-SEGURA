(async () => {
    const clientePerfil = window.supabase?.createClient(
        'https://mtbxxnunuwbmkzfzwnjy.supabase.co',
        'sb_publishable_3wUv8rwr5d_V3Ios-5i_IA_NbR5fBJp',
        { auth: { flowType: 'pkce', detectSessionInUrl: false } },
    );
    window.clientePerfil = clientePerfil; // Compartilha a sessão com Meus posts antes do carregamento assíncrono.
    let identidade;
    try {
        const { data, error } = await clientePerfil.auth.getUser();
        if (error || !data?.user) throw new Error();
        identidade = data.user;
    } catch {
        window.location.replace(new URL('login.html', window.location.href).href);
        return;
    }
    const localStorage = window.criarArmazenamentoPrivado(identidade.id);
    clientePerfil.auth.onAuthStateChange((_evento, sessao) => {
        if (sessao?.user?.id !== identidade.id) window.location.reload();
    });
/* Cada campo segue a mesma sequência do nome: pegar, salvar, carregar e escutar as mudanças. */

/* Dados pessoais: pegando os elementos do HTML. */
const nomeCompleto = document.querySelector("#nome-completo") // Pega o campo onde a pessoa escreve o nome completo.
const dataNascimento = document.querySelector("#data-nascimento") // Pega o campo onde a pessoa escolhe a data de nascimento.
const genero = document.querySelector("#genero") // Pega a lista onde a pessoa escolhe o gênero.
const documento = document.querySelector("#documento") // Pega o campo opcional onde a pessoa escreve o CPF ou RG.
const nomeNaSaudacao = document.querySelector(".saudacao strong") // Pega somente o nome que aparece depois de Olá no cabeçalho.

/* Nome: mantendo o exemplo que você já começou. */
function salvarNome(nome) { // Recebe o nome que vamos guardar.
    localStorage.setItem("conexao-segura:nome", nome) // Guarda o nome no navegador usando a mesma chave do seu código.
} // Encerra a função que salva o nome.

/* Ao chamar salvarNome(nomeDigitado), o parâmetro nome recebe o valor da variável nomeDigitado. */
function carregarNome() { // Busca o nome quando a página abre.
    return localStorage.getItem("conexao-segura:nome") || "" // Se ainda não tiver nome salvo, devolve um texto vazio.
} // Encerra a função que carrega o nome.

function atualizarSaudacao(nome) { // Atualiza o nome que aparece depois de Olá.
    if (nome === "") { // Confere se o nome está vazio.
        nomeNaSaudacao.textContent = "Usuário" // Mostra o texto padrão quando não há nome.
    } else { // Executa a outra opção quando existe um nome.
        nomeNaSaudacao.textContent = nome // Mostra o nome recebido como texto no cabeçalho.
    } // Encerra a escolha entre o nome e o texto padrão.
} // Encerra a atualização da saudação.

const nomeSalvo = carregarNome() // Busca o nome salvo assim que a página abre.
nomeCompleto.value = nomeSalvo // Preenche o campo com o nome salvo.
atualizarSaudacao(nomeSalvo) // Mostra o mesmo nome no cabeçalho.

nomeCompleto.addEventListener("input", function () { // Roda sempre que a pessoa digita ou apaga algo no nome.
    const nomeDigitado = nomeCompleto.value.trim() // Lê o nome e tira os espaços das pontas.
    atualizarSaudacao(nomeDigitado) // Atualiza o cabeçalho na hora.
    if (!usuarioConta) salvarNome(nomeDigitado) // Guarda o nome atualizado no navegador.
}) // Encerra a função e o evento do campo de nome.

/* Data de nascimento. */
function salvarDataNascimento(valor) { // Recebe a data de nascimento que vamos guardar.
    localStorage.setItem("conexao-segura:data-nascimento", valor) // Guarda a data de nascimento em uma chave própria do navegador.
} // Encerra a função que salva a data de nascimento.

function carregarDataNascimento() { // Busca a data de nascimento que foi guardado anteriormente.
    return localStorage.getItem("conexao-segura:data-nascimento") || "" // Devolve o texto salvo ou um texto vazio quando ainda não existe valor.
} // Encerra a função que carrega a data de nascimento.

const dataNascimentoSalva = carregarDataNascimento() // Busca a data de nascimento assim que a página abre.
dataNascimento.value = dataNascimentoSalva // Devolve o valor salvo ao mesmo controle do formulário.

dataNascimento.addEventListener("change", function () { // Executa quando a pessoa confirma uma nova escolha neste controle.
    const dataEscolhida = dataNascimento.value // Lê o valor escolhido exatamente no formato fornecido pelo controle.
    salvarDataNascimento(dataEscolhida) // Passa o valor lido para a função que salva no navegador.
}) // Encerra a função e o evento deste controle.

/* Gênero. */
function salvarGenero(valor) { // Recebe o gênero que vamos guardar.
    localStorage.setItem("conexao-segura:genero", valor) // Guarda o gênero em uma chave própria do navegador.
} // Encerra a função que salva o gênero.

function carregarGenero() { // Busca o gênero que foi guardado anteriormente.
    return localStorage.getItem("conexao-segura:genero") || "" // Devolve o texto salvo ou um texto vazio quando ainda não existe valor.
} // Encerra a função que carrega o gênero.

const generoSalvo = carregarGenero() // Busca o gênero assim que a página abre.
genero.value = generoSalvo // Devolve o valor salvo ao mesmo controle do formulário.

genero.addEventListener("change", function () { // Executa quando a pessoa confirma uma nova escolha neste controle.
    const generoEscolhido = genero.value // Lê o valor escolhido exatamente no formato fornecido pelo controle.
    salvarGenero(generoEscolhido) // Passa o valor lido para a função que salva no navegador.
}) // Encerra a função e o evento deste controle.

/* Documento. */
function salvarDocumento(valor) { // Recebe o documento que vamos guardar.
    localStorage.setItem("conexao-segura:documento", valor) // Guarda o documento em uma chave própria do navegador.
} // Encerra a função que salva o documento.

function carregarDocumento() { // Busca o documento que foi guardado anteriormente.
    return localStorage.getItem("conexao-segura:documento") || "" // Devolve o texto salvo ou um texto vazio quando ainda não existe valor.
} // Encerra a função que carrega o documento.

const documentoSalvo = carregarDocumento() // Busca o documento assim que a página abre.
documento.value = documentoSalvo // Devolve o valor salvo ao mesmo controle do formulário.

documento.addEventListener("input", function () { // Executa sempre que a pessoa digita ou apaga algo neste campo.
    const documentoDigitado = documento.value.trim() // Lê o valor do campo e remove espaços do começo e do final.
    salvarDocumento(documentoDigitado) // Passa o valor lido para a função que salva no navegador.
}) // Encerra a função e o evento deste controle.

/* E-mail. */
const email = document.querySelector("#email") // Pega o controle do HTML onde a pessoa informa o e-mail.

function salvarEmail(valor) { // Recebe o e-mail que vamos guardar.
    localStorage.setItem("conexao-segura:email", valor) // Guarda o e-mail em uma chave própria do navegador.
} // Encerra a função que salva o e-mail.

function carregarEmail() { // Busca o e-mail que foi guardado anteriormente.
    return localStorage.getItem("conexao-segura:email") || "" // Devolve o texto salvo ou um texto vazio quando ainda não existe valor.
} // Encerra a função que carrega o e-mail.

const emailSalvo = carregarEmail() // Busca o e-mail assim que a página abre.
email.value = emailSalvo // Devolve o valor salvo ao mesmo controle do formulário.

email.addEventListener("input", function () { // Executa sempre que a pessoa digita ou apaga algo neste campo.
    const emailDigitado = email.value.trim() // Lê o valor do campo e remove espaços do começo e do final.
    if (!usuarioConta) salvarEmail(emailDigitado) // Passa o valor lido para a função que salva no navegador.
}) // Encerra a função e o evento deste controle.

/* Telefone. */
const telefone = document.querySelector("#telefone") // Pega o controle do HTML onde a pessoa informa o telefone.

function salvarTelefone(valor) { // Recebe o telefone que vamos guardar.
    localStorage.setItem("conexao-segura:telefone", valor) // Guarda o telefone em uma chave própria do navegador.
} // Encerra a função que salva o telefone.

function carregarTelefone() { // Busca o telefone que foi guardado anteriormente.
    return localStorage.getItem("conexao-segura:telefone") || "" // Devolve o texto salvo ou um texto vazio quando ainda não existe valor.
} // Encerra a função que carrega o telefone.

const telefoneSalvo = carregarTelefone() // Busca o telefone assim que a página abre.
telefone.value = telefoneSalvo // Devolve o valor salvo ao mesmo controle do formulário.

telefone.addEventListener("input", function () { // Executa sempre que a pessoa digita ou apaga algo neste campo.
    const telefoneDigitado = telefone.value.trim() // Lê o valor do campo e remove espaços do começo e do final.
    salvarTelefone(telefoneDigitado) // Passa o valor lido para a função que salva no navegador.
}) // Encerra a função e o evento deste controle.

/* Número do WhatsApp. */
const whatsapp = document.querySelector("#whatsapp") // Pega o controle do HTML onde a pessoa informa o número do WhatsApp.

function salvarWhatsapp(valor) { // Recebe o número do WhatsApp que vamos guardar.
    localStorage.setItem("conexao-segura:whatsapp", valor) // Guarda o número do WhatsApp em uma chave própria do navegador.
} // Encerra a função que salva o número do WhatsApp.

function carregarWhatsapp() { // Busca o número do WhatsApp que foi guardado anteriormente.
    return localStorage.getItem("conexao-segura:whatsapp") || "" // Devolve o texto salvo ou um texto vazio quando ainda não existe valor.
} // Encerra a função que carrega o número do WhatsApp.

const whatsappSalvo = carregarWhatsapp() // Busca o número do WhatsApp assim que a página abre.
whatsapp.value = whatsappSalvo // Devolve o valor salvo ao mesmo controle do formulário.

whatsapp.addEventListener("input", function () { // Executa sempre que a pessoa digita ou apaga algo neste campo.
    const whatsappDigitado = whatsapp.value.trim() // Lê o valor do campo e remove espaços do começo e do final.
    salvarWhatsapp(whatsappDigitado) // Passa o valor lido para a função que salva no navegador.
}) // Encerra a função e o evento deste controle.

/* Cidade: atualiza o nome da cidade no cabeçalho. */
const cidade = document.querySelector("#cidade") // Pega o controle do HTML onde a pessoa informa a cidade.
const cidadeNoPerfil = document.querySelector("#cidade-no-perfil") // Pega o nome da cidade no cabeçalho.

function salvarCidade(valor) { // Recebe a cidade que vamos guardar.
    localStorage.setItem("conexao-segura:cidade", valor) // Guarda a cidade em uma chave própria do navegador.
} // Encerra a função que salva a cidade.

function carregarCidade() { // Busca a cidade que foi guardado anteriormente.
    return localStorage.getItem("conexao-segura:cidade") || "" // Devolve o texto salvo ou um texto vazio quando ainda não existe valor.
} // Encerra a função que carrega a cidade.

function atualizarCidade(cidade) { // Recebe o nome da cidade para mostrar no cabeçalho.
    if (cidade === "") { // Confere se o campo da cidade foi apagado.
        cidadeNoPerfil.textContent = "Sua cidade" // Volta ao texto padrão quando a cidade está vazia.
    } else { // Executa a outra opção quando a pessoa informou uma cidade.
        cidadeNoPerfil.textContent = cidade // Troca somente o nome da cidade, sem alterar o texto UF.
    } // Encerra a escolha entre a cidade e o texto padrão.
} // Encerra a atualização do nome da cidade no cabeçalho.

const cidadeSalva = carregarCidade() // Busca a cidade assim que a página abre.
cidade.value = cidadeSalva // Devolve o valor salvo ao mesmo controle do formulário.
atualizarCidade(cidadeSalva) // Mostra a cidade salva no cabeçalho.

cidade.addEventListener("input", function () { // Executa sempre que a pessoa digita ou apaga algo neste campo.
    const cidadeDigitada = cidade.value.trim() // Lê o valor do campo e remove espaços do começo e do final.
    atualizarCidade(cidadeDigitada) // Atualiza imediatamente só o nome da cidade no cabeçalho.
    salvarCidade(cidadeDigitada) // Passa o valor lido para a função que salva no navegador.
}) // Encerra a função e o evento deste controle.

/* Estado: permite editar, guardar e mostrar a UF junto da cidade. */
const uf = document.querySelector("#uf")
const ufNoPerfil = document.querySelector("#uf-no-perfil")

function salvarUf(valor) {
    localStorage.setItem("conexao-segura:uf", valor)
}

function atualizarUf(valor) {
    ufNoPerfil.textContent = valor || "UF"
}

uf.value = localStorage.getItem("conexao-segura:uf") || ""
atualizarUf(uf.value)

uf.addEventListener("change", function () {
    atualizarUf(uf.value)
    salvarUf(uf.value)
})

/* Bairro. */
const bairro = document.querySelector("#bairro") // Pega o controle do HTML onde a pessoa informa o bairro.

function salvarBairro(valor) { // Recebe o bairro que vamos guardar.
    localStorage.setItem("conexao-segura:bairro", valor) // Guarda o bairro em uma chave própria do navegador.
} // Encerra a função que salva o bairro.

function carregarBairro() { // Busca o bairro que foi guardado anteriormente.
    return localStorage.getItem("conexao-segura:bairro") || "" // Devolve o texto salvo ou um texto vazio quando ainda não existe valor.
} // Encerra a função que carrega o bairro.

const bairroSalvo = carregarBairro() // Busca o bairro assim que a página abre.
bairro.value = bairroSalvo // Devolve o valor salvo ao mesmo controle do formulário.

bairro.addEventListener("input", function () { // Executa sempre que a pessoa digita ou apaga algo neste campo.
    const bairroDigitado = bairro.value.trim() // Lê o valor do campo e remove espaços do começo e do final.
    salvarBairro(bairroDigitado) // Passa o valor lido para a função que salva no navegador.
}) // Encerra a função e o evento deste controle.

/* Nome do contato de apoio. */
const contatoApoio = document.querySelector("#contato-apoio") // Pega o controle do HTML onde a pessoa informa o nome do contato de apoio.

function salvarContatoApoio(valor) { // Recebe o nome do contato de apoio que vamos guardar.
    localStorage.setItem("conexao-segura:contato-apoio", valor) // Guarda o nome do contato de apoio em uma chave própria do navegador.
} // Encerra a função que salva o nome do contato de apoio.

function carregarContatoApoio() { // Busca o nome do contato de apoio que foi guardado anteriormente.
    return localStorage.getItem("conexao-segura:contato-apoio") || "" // Devolve o texto salvo ou um texto vazio quando ainda não existe valor.
} // Encerra a função que carrega o nome do contato de apoio.

const contatoApoioSalvo = carregarContatoApoio() // Busca o nome do contato de apoio assim que a página abre.
contatoApoio.value = contatoApoioSalvo // Devolve o valor salvo ao mesmo controle do formulário.

contatoApoio.addEventListener("input", function () { // Executa sempre que a pessoa digita ou apaga algo neste campo.
    const contatoApoioDigitado = contatoApoio.value.trim() // Lê o valor do campo e remove espaços do começo e do final.
    salvarContatoApoio(contatoApoioDigitado) // Passa o valor lido para a função que salva no navegador.
}) // Encerra a função e o evento deste controle.

/* Telefone de apoio. */
const telefoneApoio = document.querySelector("#telefone-apoio") // Pega o controle do HTML onde a pessoa informa o telefone de apoio.

function salvarTelefoneApoio(valor) { // Recebe o telefone de apoio que vamos guardar.
    localStorage.setItem("conexao-segura:telefone-apoio", valor) // Guarda o telefone de apoio em uma chave própria do navegador.
} // Encerra a função que salva o telefone de apoio.

function carregarTelefoneApoio() { // Busca o telefone de apoio que foi guardado anteriormente.
    return localStorage.getItem("conexao-segura:telefone-apoio") || "" // Devolve o texto salvo ou um texto vazio quando ainda não existe valor.
} // Encerra a função que carrega o telefone de apoio.

const telefoneApoioSalvo = carregarTelefoneApoio() // Busca o telefone de apoio assim que a página abre.
telefoneApoio.value = telefoneApoioSalvo // Devolve o valor salvo ao mesmo controle do formulário.

telefoneApoio.addEventListener("input", function () { // Executa sempre que a pessoa digita ou apaga algo neste campo.
    const telefoneApoioDigitado = telefoneApoio.value.trim() // Lê o valor do campo e remove espaços do começo e do final.
    salvarTelefoneApoio(telefoneApoioDigitado) // Passa o valor lido para a função que salva no navegador.
}) // Encerra a função e o evento deste controle.

/* Relação ou parentesco do contato de apoio. */
const relacaoApoio = document.querySelector("#relacao-apoio") // Pega o controle do HTML onde a pessoa informa a relação com o contato de apoio.

function salvarRelacaoApoio(valor) { // Recebe a relação com o contato de apoio que vamos guardar.
    localStorage.setItem("conexao-segura:relacao-apoio", valor) // Guarda a relação com o contato de apoio em uma chave própria do navegador.
} // Encerra a função que salva a relação com o contato de apoio.

function carregarRelacaoApoio() { // Busca a relação com o contato de apoio que foi guardado anteriormente.
    return localStorage.getItem("conexao-segura:relacao-apoio") || "" // Devolve o texto salvo ou um texto vazio quando ainda não existe valor.
} // Encerra a função que carrega a relação com o contato de apoio.

const relacaoApoioSalva = carregarRelacaoApoio() // Busca a relação com o contato de apoio assim que a página abre.
relacaoApoio.value = relacaoApoioSalva // Devolve o valor salvo ao mesmo controle do formulário.

relacaoApoio.addEventListener("change", function () { // Executa quando a pessoa confirma uma nova escolha neste controle.
    const relacaoEscolhida = relacaoApoio.value // Lê o valor escolhido exatamente no formato fornecido pelo controle.
    salvarRelacaoApoio(relacaoEscolhida) // Passa o valor lido para a função que salva no navegador.
}) // Encerra a função e o evento deste controle.

/* Caixas de seleção: checked informa se a opção está marcada ou desmarcada. */
/* O localStorage guarda textos. Por isso, ao carregar uma opção, comparamos o texto salvo com "true" para obter true ou false. */

/* Usar o mesmo número do telefone no WhatsApp. */
const mesmoNumeroWhatsapp = document.querySelector("#whatsapp-mesmo-numero") // Pega a caixa de seleção que controla esta opção.

function salvarMesmoNumeroWhatsapp(marcado) { // Recebe true para a opção marcada ou false para a opção desmarcada.
    localStorage.setItem("conexao-segura:whatsapp-mesmo-numero", marcado) // Guarda o estado da opção; o navegador transforma o valor em texto.
} // Encerra a função que salva o estado desta opção.

function carregarMesmoNumeroWhatsapp() { // Busca o estado que foi salvo para esta opção.
    const valorSalvo = localStorage.getItem("conexao-segura:whatsapp-mesmo-numero") // Busca o texto salvo, que pode ser "true", "false" ou null.
    if (valorSalvo === null) { // Confere se esta opção ainda nunca foi salva.
        return true // Mantém a opção inicialmente ligada, como já está no HTML.
    } // Encerra a verificação do primeiro acesso.
    return valorSalvo === "true" // Devolve true somente quando o texto salvo é "true", preservando também o estado desligado.
} // Encerra a função que carrega o estado desta opção.

const mesmoNumeroWhatsappSalvo = carregarMesmoNumeroWhatsapp() // Busca o estado desta opção quando a página abre.
mesmoNumeroWhatsapp.checked = mesmoNumeroWhatsappSalvo // Marca ou desmarca a caixa usando o estado que foi carregado.

mesmoNumeroWhatsapp.addEventListener("change", function () { // Executa quando a pessoa marca ou desmarca esta opção.
    const opcaoMarcada = mesmoNumeroWhatsapp.checked // Lê true ou false pela propriedade checked, em vez de usar value.
    salvarMesmoNumeroWhatsapp(opcaoMarcada) // Guarda o estado atual da opção no navegador.
}) // Encerra a função e o evento desta opção.

/* Receber alertas da minha região. */
const alertasRegiao = document.querySelector("#alertas-regiao") // Pega a caixa de seleção que controla esta opção.

function salvarAlertasRegiao(marcado) { // Recebe true para a opção marcada ou false para a opção desmarcada.
    localStorage.setItem("conexao-segura:alertas-regiao", marcado) // Guarda o estado da opção; o navegador transforma o valor em texto.
} // Encerra a função que salva o estado desta opção.

function carregarAlertasRegiao() { // Busca o estado que foi salvo para esta opção.
    const valorSalvo = localStorage.getItem("conexao-segura:alertas-regiao") // Busca o texto salvo, que pode ser "true", "false" ou null.
    if (valorSalvo === null) { // Confere se esta opção ainda nunca foi salva.
        return true // Mantém a opção inicialmente ligada, como já está no HTML.
    } // Encerra a verificação do primeiro acesso.
    return valorSalvo === "true" // Devolve true somente quando o texto salvo é "true", preservando também o estado desligado.
} // Encerra a função que carrega o estado desta opção.

const alertasRegiaoSalvo = carregarAlertasRegiao() // Busca o estado desta opção quando a página abre.
alertasRegiao.checked = alertasRegiaoSalvo // Marca ou desmarca a caixa usando o estado que foi carregado.

alertasRegiao.addEventListener("change", function () { // Executa quando a pessoa marca ou desmarca esta opção.
    const opcaoMarcada = alertasRegiao.checked // Lê true ou false pela propriedade checked, em vez de usar value.
    salvarAlertasRegiao(opcaoMarcada) // Guarda o estado atual da opção no navegador.
}) // Encerra a função e o evento desta opção.

/* Compartilhar localização durante trajetos. */
const compartilharLocalizacao = document.querySelector("#compartilhar-localizacao") // Pega a caixa de seleção que controla esta opção.

function salvarCompartilharLocalizacao(marcado) { // Recebe true para a opção marcada ou false para a opção desmarcada.
    localStorage.setItem("conexao-segura:compartilhar-localizacao", marcado) // Guarda o estado da opção; o navegador transforma o valor em texto.
} // Encerra a função que salva o estado desta opção.

function carregarCompartilharLocalizacao() { // Busca o estado que foi salvo para esta opção.
    return localStorage.getItem("conexao-segura:compartilhar-localizacao") === "true" // Devolve true se a opção foi salva ligada; sem valor salvo, mantém a opção desligada.
} // Encerra a função que carrega o estado desta opção.

const compartilharLocalizacaoSalvo = carregarCompartilharLocalizacao() // Busca o estado desta opção quando a página abre.
compartilharLocalizacao.checked = compartilharLocalizacaoSalvo // Marca ou desmarca a caixa usando o estado que foi carregado.

compartilharLocalizacao.addEventListener("change", function () { // Executa quando a pessoa marca ou desmarca esta opção.
    const opcaoMarcada = compartilharLocalizacao.checked // Lê true ou false pela propriedade checked, em vez de usar value.
    salvarCompartilharLocalizacao(opcaoMarcada) // Guarda o estado atual da opção no navegador.
}) // Encerra a função e o evento desta opção.

/* Receber notificações da comunidade. */
const notificacoesComunidade = document.querySelector("#notificacoes-comunidade") // Pega a caixa de seleção que controla esta opção.

function salvarNotificacoesComunidade(marcado) { // Recebe true para a opção marcada ou false para a opção desmarcada.
    localStorage.setItem("conexao-segura:notificacoes-comunidade", marcado) // Guarda o estado da opção; o navegador transforma o valor em texto.
} // Encerra a função que salva o estado desta opção.

function carregarNotificacoesComunidade() { // Busca o estado que foi salvo para esta opção.
    const valorSalvo = localStorage.getItem("conexao-segura:notificacoes-comunidade") // Busca o texto salvo, que pode ser "true", "false" ou null.
    if (valorSalvo === null) { // Confere se esta opção ainda nunca foi salva.
        return true // Mantém a opção inicialmente ligada, como já está no HTML.
    } // Encerra a verificação do primeiro acesso.
    return valorSalvo === "true" // Devolve true somente quando o texto salvo é "true", preservando também o estado desligado.
} // Encerra a função que carrega o estado desta opção.

const notificacoesComunidadeSalvo = carregarNotificacoesComunidade() // Busca o estado desta opção quando a página abre.
notificacoesComunidade.checked = notificacoesComunidadeSalvo // Marca ou desmarca a caixa usando o estado que foi carregado.

notificacoesComunidade.addEventListener("change", function () { // Executa quando a pessoa marca ou desmarca esta opção.
    const opcaoMarcada = notificacoesComunidade.checked // Lê true ou false pela propriedade checked, em vez de usar value.
    salvarNotificacoesComunidade(opcaoMarcada) // Guarda o estado atual da opção no navegador.
}) // Encerra a função e o evento desta opção.

/* Botão Salvar alterações: reúne as mesmas funções que já salvam cada campo. */
const botaoSalvar = document.querySelector(".botao-salvar") // Pega o botão principal do formulário.


const statusConta = document.querySelector("#status-conta"); // Seleciona a mensagem de status do formulário.
let clienteConta; // Guarda o cliente que faz os pedidos ao Supabase.
let usuarioConta; // Guarda os dados mais recentes da conta autenticada.

botaoSalvar.addEventListener("click", async () => { // Executa quando a pessoa clica em Salvar alterações.
    if (!nomeCompleto.reportValidity() || !email.reportValidity() || !nomeCompleto.value.trim()) { // Valida os campos e rejeita um nome composto apenas por espaços.
        statusConta.textContent = "Preencha o nome e o e-mail para salvar."; // Explica quais campos precisam ser preenchidos.
        return; // Interrompe o envio enquanto os campos estiverem inválidos.
    } // Encerra a validação.

    botaoSalvar.disabled = true; // Impede cliques repetidos durante o envio.
    statusConta.textContent = "Salvando…"; // Informa que o salvamento está em andamento.
    let mensagem = "Alterações salvas neste navegador."; // Define a mensagem padrão para quem está sem sessão.
    let contaAtualizada = false; // Marca se houve uma atualização aceita pelo Supabase.

    try { // Trata falhas do Supabase e do armazenamento local.
        if (usuarioConta) { // Verifica se existe uma conta autenticada.
            const nome = nomeCompleto.value.trim(); // Lê o nome e remove espaços das pontas.
            const endereco = email.value.trim(); // Lê o e-mail e remove espaços das pontas.
            const alteracoes = {}; // Cria o objeto que receberá os campos alterados.
            if (nome !== usuarioConta.user_metadata?.nome) alteracoes.data = { nome }; // Inclui o nome nos metadados se o campo mudou.
            const mudouEmail = endereco.toLowerCase() !== usuarioConta.email?.toLowerCase(); // Compara os endereços sem diferenciar maiúsculas de minúsculas.
            if (mudouEmail) alteracoes.email = endereco; // Inclui o e-mail se o endereço mudou.

            if (Object.keys(alteracoes).length) { // Chama o Supabase somente se houver campos para atualizar.
                // Atualiza apenas a conta da sessão autenticada.
                const { data, error } = await clienteConta.auth.updateUser(alteracoes); // Espera a resposta da atualização da conta.
                if (error || !data?.user) { // Verifica se houve erro ou se veio uma resposta sem usuário.
                    statusConta.textContent = "Não foi possível atualizar a conta. Confira os dados e tente novamente."; // Mostra que a atualização da conta falhou.
                    return; // Encerra a tentativa com erro.
                } // Encerra o tratamento da resposta com erro.
                usuarioConta = data.user; // Atualiza a referência com os dados devolvidos pelo Supabase.
                contaAtualizada = true; // Registra que a alteração na conta foi aceita.
            } // Encerra o envio de alterações ao Supabase.
            mensagem = mudouEmail && endereco.toLowerCase() !== usuarioConta.email?.toLowerCase() // Confere se o novo endereço ainda aguarda confirmação.
                ? "Alterações salvas. Confira seu e-mail para confirmar o novo endereço." // Orienta a pessoa a confirmar a alteração por e-mail.
                : "Alterações salvas com sucesso."; // Confirma o salvamento quando não há troca pendente.
        } // Encerra o fluxo da conta autenticada.

        salvarCamposLocais(); // Grava as demais informações no navegador.
        statusConta.textContent = mensagem; // Mostra o resultado na tela.
    } catch { // Trata uma exceção durante o salvamento.
        statusConta.textContent = contaAtualizada // Escolhe o aviso conforme o que já foi salvo.
            ? "Conta atualizada. As demais preferências não puderam ser gravadas neste navegador." // Informa que a conta foi atualizada, mas a gravação local falhou.
            : "Não foi possível salvar as alterações. Tente novamente."; // Informa que a tentativa falhou antes de atualizar a conta.
    } finally { // Executa tanto no sucesso quanto na falha.
        botaoSalvar.disabled = false; // Reativa o botão Salvar alterações.
    } // Encerra a liberação do botão.
}); // Encerra o evento de clique.

function salvarCamposLocais() {
    const nomeDigitado = nomeCompleto.value.trim() // Lê o nome atual, retirando os espaços das pontas.
    const cidadeDigitada = cidade.value.trim() // Lê a cidade atual, retirando os espaços das pontas.
    if (!usuarioConta) salvarNome(nomeDigitado) // Guarda o nome com a função que você já começou.
    salvarDataNascimento(dataNascimento.value) // Guarda a data de nascimento que está no controle agora.
    salvarGenero(genero.value) // Guarda o gênero que está no controle agora.
    salvarDocumento(documento.value.trim()) // Guarda o documento que está no controle agora.
    if (!usuarioConta) salvarEmail(email.value.trim()) // Guarda o e-mail que está no controle agora.
    salvarTelefone(telefone.value.trim()) // Guarda o telefone que está no controle agora.
    salvarWhatsapp(whatsapp.value.trim()) // Guarda o número do WhatsApp que está no controle agora.
    salvarCidade(cidadeDigitada) // Guarda a cidade que está no controle agora.
    salvarUf(uf.value) // Guarda o estado escolhido no formulário.
    salvarBairro(bairro.value.trim()) // Guarda o bairro que está no controle agora.
    salvarContatoApoio(contatoApoio.value.trim()) // Guarda o nome do contato de apoio que está no controle agora.
    salvarTelefoneApoio(telefoneApoio.value.trim()) // Guarda o telefone de apoio que está no controle agora.
    salvarRelacaoApoio(relacaoApoio.value) // Guarda a relação com o contato de apoio que está no controle agora.
    salvarMesmoNumeroWhatsapp(mesmoNumeroWhatsapp.checked) // Guarda o estado da opção usar o mesmo número do telefone no whatsapp.
    salvarAlertasRegiao(alertasRegiao.checked) // Guarda o estado da opção receber alertas da minha região.
    salvarCompartilharLocalizacao(compartilharLocalizacao.checked) // Guarda o estado da opção compartilhar localização durante trajetos.
    salvarNotificacoesComunidade(notificacoesComunidade.checked) // Guarda o estado da opção receber notificações da comunidade.
    atualizarSaudacao(nomeDigitado) // Mantém a saudação de acordo com o nome que acabou de ser salvo.
    atualizarCidade(cidadeDigitada) // Mantém o cabeçalho de acordo com a cidade salva.
    atualizarUf(uf.value) // Mantém a UF do cabeçalho de acordo com o estado salvo.
}


/* Foto da conta e editor de recorte. */
const botaoFoto = document.querySelector(".botao-foto");
const arquivoFoto = document.querySelector("#arquivo-foto");
const fotoPerfil = document.querySelector("#foto-perfil");
const iniciaisAvatar = document.querySelector(".iniciais-avatar");
const ajusteFoto = document.querySelector("#ajuste-foto");
const previaFoto = document.querySelector("#previa-foto");
const aplicarFoto = document.querySelector("#aplicar-foto");
const erroFoto = document.querySelector("#erro-foto");
const zoomFoto = document.querySelector("#zoom-foto");
const posicaoX = document.querySelector("#x-foto");
const posicaoY = document.querySelector("#y-foto");
const chaveFotoLocal = "conexao-segura:foto-perfil";
let chaveFoto = chaveFotoLocal;
let imagemEmEdicao;

function mostrarFoto(endereco) {
    fotoPerfil.hidden = true; // Mantém a inicial até a foto carregar.
    iniciaisAvatar.hidden = false;
    fotoPerfil.src = endereco;
}

fotoPerfil.addEventListener("load", () => {
    fotoPerfil.hidden = false;
    iniciaisAvatar.hidden = true;
});

async function carregarFotoDaConta() { // Carrega os dados e a foto da sessão existente.
    botaoFoto.disabled = botaoSalvar.disabled = true; // Pausa as ações até identificar a conta.
    try { // Protege o carregamento caso a sessão ou o armazenamento falhe.
        clienteConta = clientePerfil;
        const resposta = await clienteConta?.auth.getUser(); // Usa a sessão existente do login.
        const usuario = resposta?.data?.user; // Extrai o usuário da resposta quando ele existe.
        if (usuario) { // Preenche os campos se a pessoa estiver autenticada.
            usuarioConta = usuario; // Guarda a conta para comparar os valores no salvamento.
            const perfil = usuario.user_metadata; // Lê os metadados do perfil.
            nomeCompleto.value = perfil?.nome || perfil?.full_name || perfil?.name || ""; // Procura o nome salvo e, como alternativa, o nome do Google.
            email.value = usuario.email || ""; // Preenche o e-mail da conta.
            atualizarSaudacao(nomeCompleto.value); // Mostra o mesmo nome na saudação.
        } // Encerra o preenchimento dos dados da conta.
        // Cada conta guarda sua própria foto neste navegador.
        if (usuario) chaveFoto = chaveFotoLocal + ":" + usuario.id; // Usa o ID da conta para identificar sua foto local.
        const fotoLocal = localStorage.getItem(chaveFoto); // Procura uma foto personalizada no navegador.
        if (fotoLocal) { // Verifica se já há uma foto personalizada.
            mostrarFoto(fotoLocal); // Exibe o recorte salvo.
            return; // Encerra o carregamento porque a foto local tem prioridade.
        } // Encerra a verificação da foto local.

        const perfil = usuario?.user_metadata; // Lê os metadados do usuário, se estiver disponível.
        const fotoGoogle = perfil?.avatar_url || perfil?.picture; // Procura a URL da foto nos campos usados pelo Google.
        if (fotoGoogle) { // Continua se há uma URL de foto.
            const url = new URL(fotoGoogle); // Interpreta o endereço para validar o protocolo e o domínio.
            if (url.protocol === "https:" && url.hostname.endsWith(".googleusercontent.com")) { // Aceita fotos HTTPS hospedadas pelo Google.
                fotoPerfil.referrerPolicy = "no-referrer"; // Evita informar de qual página veio o pedido da foto.
                mostrarFoto(url.href); // Exibe a foto do Google.
            } // Encerra a validação da URL.
        } // Encerra a verificação da foto do Google.
    } catch { // Trata falhas ao carregar a conta ou a foto.
        // A inicial permanece visível se a sessão ou o armazenamento falhar.
    } finally { // Libera as ações mesmo quando o carregamento falha.
        botaoFoto.disabled = botaoSalvar.disabled = false; // Reativa os botões de foto e de salvamento.
    } // Encerra a liberação dos botões.
} // Encerra o carregamento da conta.

function desenharRecorte() {
    if (!imagemEmEdicao) return;
    const largura = imagemEmEdicao.naturalWidth;
    const altura = imagemEmEdicao.naturalHeight;
    const lado = Math.min(largura, altura) / Number(zoomFoto.value);
    // A posição escolhe quanto do espaço disponível fica antes do recorte.
    const x = (largura - lado) * Number(posicaoX.value) / 100;
    const y = (altura - lado) * Number(posicaoY.value) / 100;
    const contexto = previaFoto.getContext("2d");
    contexto.clearRect(0, 0, previaFoto.width, previaFoto.height);
    contexto.drawImage(imagemEmEdicao, x, y, lado, lado, 0, 0, previaFoto.width, previaFoto.height);
}

for (const controle of [zoomFoto, posicaoX, posicaoY]) {
    controle.addEventListener("input", desenharRecorte);
}

botaoFoto.addEventListener("click", () => arquivoFoto.click());

arquivoFoto.addEventListener("change", async () => {
    const arquivo = arquivoFoto.files[0];
    if (!arquivo) return;
    arquivoFoto.value = ""; // Permite escolher o mesmo arquivo novamente.
    botaoFoto.disabled = true;
    const endereco = URL.createObjectURL(arquivo);
    try {
        const imagem = new Image();
        imagem.src = endereco;
        await imagem.decode();
        imagemEmEdicao = imagem;
        zoomFoto.value = "1";
        posicaoX.value = posicaoY.value = "50";
        erroFoto.textContent = "";
        desenharRecorte();
        ajusteFoto.showModal();
    } catch {
        alert("Não foi possível abrir essa imagem. Escolha outra foto.");
    } finally {
        URL.revokeObjectURL(endereco);
        botaoFoto.disabled = false;
    }
});

aplicarFoto.addEventListener("click", () => {
    if (!imagemEmEdicao) return;
    try {
        // Salva só o recorte de 384 px. A foto original não é enviada ao servidor.
        const foto = previaFoto.toDataURL("image/webp", 0.85);
        localStorage.setItem(chaveFoto, foto);
        mostrarFoto(foto);
        ajusteFoto.close();
    } catch {
        erroFoto.textContent = "Não foi possível salvar a foto neste navegador.";
    }
});

ajusteFoto.addEventListener("close", () => {
    imagemEmEdicao = null;
    botaoFoto.focus();
});

carregarFotoDaConta();


/* Privacidade e segurança da conta. */
const formularioSenha = document.querySelector("#form-senha-conta"); // Seleciona o formulário de senha.
const sairOutrasSessoes = document.querySelector("#sair-outras-sessoes"); // Seleciona a ação que preserva a sessão atual.
const testarLocalizacao = document.querySelector("#testar-localizacao-conta"); // Seleciona o teste de geolocalização.
const statusLocalizacao = testarLocalizacao.closest("dialog").querySelector("[data-status-seguranca]"); // Localiza o aviso no diálogo.

async function consultarLocalizacao() { // Lê a preferência do navegador sem pedir coordenadas.
    const mensagens = { granted: "Localização permitida.", denied: "Localização bloqueada.", prompt: "Localização ainda não autorizada." }; // Traduz os estados da API.
    try { // Nem todo navegador permite consultar essa opção.
        const permissao = await navigator.permissions.query({ name: "geolocation" }); // Consulta a permissão deste site.
        statusLocalizacao.textContent = mensagens[permissao.state]; // Mostra o estado atual.
    } catch { // Permite usar o teste direto quando a consulta não está disponível.
        statusLocalizacao.textContent = "Use o botão de teste para verificar o acesso neste navegador."; // Orienta a próxima ação.
    } // Encerra a consulta.
} // Encerra a verificação de permissão.

for (const botao of document.querySelectorAll("[data-seguranca]")) { // Configura os três botões da seção.
    botao.addEventListener("click", () => { // Abre o diálogo correspondente.
        const tipo = botao.dataset.seguranca; // Lê qual ação foi selecionada.
        const dialogo = document.getElementById("seguranca-" + tipo); // Localiza a janela dessa ação.
        const status = dialogo.querySelector("[data-status-seguranca]"); // Localiza a mensagem daquela janela.
        if (tipo === "senha") { // Prepara o formulário antes de abrir.
            formularioSenha.reset(); // Descarta senhas de uma tentativa anterior.
            formularioSenha.querySelector("[type=submit]").disabled = !usuarioConta; // Exige sessão para trocar a senha.
            status.textContent = usuarioConta ? "" : "Entre na sua conta para alterar a senha."; // Explica como liberar a ação.
        } // Encerra o preparo da senha.
        if (tipo === "sessoes") { // Informa se há uma sessão neste navegador.
            sairOutrasSessoes.disabled = !usuarioConta; // Só permite revogar sessões quando autenticado.
            status.textContent = usuarioConta ? "Sessão ativa neste navegador." : "Nenhuma sessão autenticada neste navegador."; // Mostra o estado conhecido.
        } // Encerra o preparo das sessões.
        if (tipo === "localizacao") consultarLocalizacao(); // Atualiza o estado sem disparar um pedido de permissão.
        dialogo.showModal(); // Mostra a janela com foco e suporte à tecla Esc.
    }); // Encerra a abertura.
} // Encerra a configuração dos botões.

for (const botao of document.querySelectorAll("[data-fechar-seguranca]")) { // Seleciona os botões Fechar.
    botao.addEventListener("click", () => botao.closest("dialog").close()); // Fecha a janela do botão clicado.
} // Encerra a configuração dos botões Fechar.

formularioSenha.closest("dialog").addEventListener("close", () => formularioSenha.reset()); // Limpa as senhas ao fechar.

formularioSenha.addEventListener("submit", async (evento) => { // Intercepta o envio da nova senha.
    evento.preventDefault(); // Evita recarregar a página.
    const status = formularioSenha.closest("dialog").querySelector("[data-status-seguranca]"); // Localiza o feedback.
    const botao = formularioSenha.querySelector("[type=submit]"); // Localiza o botão que envia.
    if (!usuarioConta || !clienteConta || botao.disabled) return; // Exige sessão e evita envios duplicados.
    const senha = document.getElementById("nova-senha-conta").value; // Lê a senha como foi digitada.
    const confirmacao = document.getElementById("confirmar-senha-conta").value; // Lê a confirmação.
    if (senha !== confirmacao) { // Verifica se as senhas coincidem.
        status.textContent = "As senhas precisam ser iguais."; // Mantém os campos disponíveis para correção.
        return; // Encerra sem enviar a senha.
    } // Encerra a comparação.
    botao.disabled = true; // Evita um segundo envio enquanto o primeiro está em andamento.
    status.textContent = "Salvando a senha…"; // Mostra que o pedido está em andamento.
    try { // Trata a resposta do Supabase e falhas de conexão.
        const { error } = await clienteConta.auth.updateUser({ password: senha }); // Pede a alteração na conta autenticada.
        if (error) { // O Supabase pode exigir um novo login ou aplicar regras de senha.
            status.textContent = error.code === "reauthentication_needed"
                ? "Entre novamente e tente alterar a senha."
                : "Não foi possível alterar a senha. Confira os dados e tente novamente.";
            return; // Mantém o formulário aberto para nova tentativa.
        } // Encerra o tratamento do erro.
        formularioSenha.reset(); // Limpa a senha da tela depois que o Supabase aceita.
        status.textContent = "Senha atualizada."; // Confirma o resultado.
    } catch { // Trata falha de comunicação.
        status.textContent = "Não foi possível conectar. Tente novamente."; // Explica que a alteração não pôde ser confirmada.
    } finally { // Libera o botão em qualquer resultado.
        botao.disabled = false; // Permite uma nova tentativa.
    } // Encerra o envio.
}); // Encerra a configuração do formulário.

sairOutrasSessoes.addEventListener("click", async () => { // Revoga somente as outras sessões.
    if (!usuarioConta || !clienteConta) return; // Exige uma conta autenticada.
    const status = sairOutrasSessoes.closest("dialog").querySelector("[data-status-seguranca]"); // Localiza o feedback.
    sairOutrasSessoes.disabled = true; // Evita pedidos repetidos.
    status.textContent = "Encerrando outras sessões…"; // Mostra o andamento.
    try { // Trata a resposta do Supabase.
        const { error } = await clienteConta.auth.signOut({ scope: "others" }); // Mantém a sessão deste navegador.
        if (error) throw error; // Usa o aviso de falha se o Supabase rejeitar o pedido.
        status.textContent = "Outras sessões revogadas. Você continua conectado aqui."; // Confirma o resultado.
    } catch { // Trata falha ao revogar as outras sessões.
        status.textContent = "Não foi possível encerrar as outras sessões. Tente novamente."; // Orienta uma nova tentativa.
    } finally { // Reativa o controle em qualquer resultado.
        sairOutrasSessoes.disabled = false; // Libera o botão.
    } // Encerra a revogação.
}); // Encerra a configuração de sessões.

testarLocalizacao.addEventListener("click", () => { // Solicita acesso somente após o clique.
    if (!navigator.geolocation) { // Verifica se o navegador oferece geolocalização.
        statusLocalizacao.textContent = "Localização indisponível neste navegador ou endereço."; // Mostra por que o teste não pode iniciar.
        return; // Encerra sem pedir permissão.
    } // Encerra a verificação de disponibilidade.
    testarLocalizacao.disabled = true; // Impede testes simultâneos.
    statusLocalizacao.textContent = "Verificando a localização…"; // Mostra que o navegador está tentando acessar.
    navigator.geolocation.getCurrentPosition( // O navegador decide se precisa mostrar um pedido de permissão.
        () => { // Confirma que o acesso funcionou sem ler nem guardar as coordenadas.
            statusLocalizacao.textContent = "Localização permitida e funcionando."; // Exibe o resultado.
            testarLocalizacao.disabled = false; // Libera o botão após sucesso.
        }, // Encerra o callback de sucesso.
        erro => { // Recebe a falha do navegador.
            statusLocalizacao.textContent = erro.code === 1 ? "Acesso à localização bloqueado pelo navegador." : "Não foi possível obter a localização agora."; // Distingue bloqueio de falha de sinal.
            testarLocalizacao.disabled = false; // Libera o botão após falha.
        }, // Encerra o callback de erro.
        { timeout: 10000 }, // Limita o tempo de espera.
    ); // Encerra o pedido de localização.
}); // Encerra a configuração do teste.


/* Sugestões de localização e preenchimento pelo local atual. */
const usarLocalizacaoConta = document.querySelector("#usar-localizacao-conta"); // Pega o botão de localização.
const statusLocalizacaoConta = document.querySelector("#status-localizacao-conta"); // Pega o aviso da seção.
const tiposCidadeConta = ["municipality", "locality"]; // Prioriza municípios e aceita localidades.
const tiposBairroConta = ["neighbourhood", "municipal_district"]; // Limita a busca de bairro aos tipos relacionados.
let revisaoLocalizacaoConta = 0; // Impede que uma resposta atrasada sobrescreva a edição manual.

async function geocodificarLocalizacaoConta(consulta, tipos, sinal, buscaReversa = false) { // Usa a mesma API do mapa.
    const caminho = buscaReversa ? consulta : encodeURIComponent(consulta); // Preserva a vírgula de longitude e latitude.
    const url = new URL("https://api.maptiler.com/geocoding/" + caminho + ".json"); // Monta a URL do serviço.
    url.search = new URLSearchParams({ key: "1210fmf60PURWzVOx1Ow", language: "pt", types: tipos.join(","), limit: "6" }); // Define idioma, tipos e limite.
    if (!buscaReversa) url.searchParams.set("country", "br"); // Restringe sugestões de texto ao Brasil.
    const resposta = await fetch(url, { signal: sinal }); // Espera os locais encontrados.
    if (!resposta.ok) throw new Error("Busca indisponível"); // Trata respostas HTTP de erro.
    return (await resposta.json()).features ?? []; // Devolve a lista de resultados.
} // Encerra a consulta.

for (const [campo, tipos] of [[cidade, tiposCidadeConta], [bairro, tiposBairroConta]]) { // Configura os dois campos.
    let temporizador; // Espera uma pausa curta na digitação.
    let pedido; // Permite cancelar a pesquisa anterior.
    const lista = campo.list; // Pega a lista de sugestões do campo.
    campo.addEventListener("input", () => { // Atualiza as opções conforme a pessoa digita.
        revisaoLocalizacaoConta++; // Marca que houve uma edição manual.
        clearTimeout(temporizador); // Descarta uma consulta agendada.
        pedido?.abort(); // Cancela uma consulta anterior ainda em andamento.
        lista.replaceChildren(); // Remove resultados da busca anterior.
        const texto = campo.value.trim(); // Lê o texto digitado.
        if (texto.length < 2) return; // Começa a sugerir a partir de duas letras.
        const consulta = campo === bairro && cidade.value.trim() ? texto + ", " + cidade.value.trim() : texto; // Usa a cidade para contextualizar o bairro.
        temporizador = setTimeout(async () => { // Aguarda 250 ms após a última tecla.
            const controlador = new AbortController(); // Controla apenas esta consulta.
            pedido = controlador; // Permite cancelá-la ao digitar de novo.
            try { // Trata falhas sem impedir digitação manual.
                const resultados = await geocodificarLocalizacaoConta(consulta, tipos, controlador.signal); // Busca sugestões.
                if (controlador.signal.aborted || campo.value.trim() !== texto) return; // Ignora uma resposta que já perdeu a validade.
                for (const local of resultados) { // Monta as opções do navegador.
                    if (local.text) lista.append(new Option(local.place_name || local.text, local.text)); // Guarda o nome curto e mostra o contexto.
                } // Encerra a montagem.
            } catch { // A pessoa ainda pode digitar o nome manualmente.
            } // Encerra a consulta.
        }, 250); // Aguarda uma pausa curta.
    }); // Encerra a reação à digitação.
} // Encerra a configuração dos campos.

function nomeDoLugarConta(resultados, tipos) { // Escolhe o nome do tipo de local desejado.
    const locais = resultados.flatMap(local => [local, ...(local.context ?? [])]); // Reúne resultados e informações da região.
    for (const tipo of tipos) { // Respeita a prioridade de município ou bairro.
        const local = locais.find(item => item.text && item.id?.startsWith(tipo + ".")); // Encontra o primeiro nome daquele tipo.
        if (local) return local.text; // Devolve o nome encontrado.
    } // Encerra a procura.
    return ""; // Permite deixar o campo atual quando o serviço não reconhece o local.
} // Encerra a extração do nome.

usarLocalizacaoConta.addEventListener("click", async () => { // Solicita a posição depois do clique.
    if (!navigator.geolocation) { // Verifica se há geolocalização disponível.
        statusLocalizacaoConta.textContent = "Localização indisponível. Preencha a cidade e o bairro manualmente."; // Orienta a alternativa.
        return; // Encerra o pedido.
    } // Encerra a verificação.

    const revisao = revisaoLocalizacaoConta; // Guarda a versão dos campos antes do pedido.
    usarLocalizacaoConta.disabled = true; // Impede cliques repetidos.
    statusLocalizacaoConta.textContent = "Buscando sua localização…"; // Mostra o andamento.
    try { // Trata bloqueios e erros de rede.
        const posicao = await new Promise((resolver, rejeitar) => { // Espera o navegador devolver a posição.
            navigator.geolocation.getCurrentPosition(resolver, rejeitar, { enableHighAccuracy: true, timeout: 10000 }); // Pede a melhor leitura disponível.
        }); // Encerra o pedido ao navegador.
        const { longitude, latitude } = posicao.coords; // Lê as coordenadas retornadas.
        const resultados = await geocodificarLocalizacaoConta(longitude + "," + latitude, [...tiposCidadeConta, ...tiposBairroConta], undefined, true); // Converte coordenadas em nomes.
        if (revisao !== revisaoLocalizacaoConta) { // Preserva o que a pessoa digitou enquanto esperava.
            statusLocalizacaoConta.textContent = "Mantivemos os valores que você editou."; // Explica por que o preenchimento foi ignorado.
            return; // Sai sem alterar os campos.
        } // Encerra a comparação.
        const nomeCidade = nomeDoLugarConta(resultados, tiposCidadeConta); // Extrai a cidade.
        const nomeBairro = nomeDoLugarConta(resultados, tiposBairroConta); // Extrai o bairro quando disponível.
        if (nomeCidade) { // Atualiza a cidade apenas quando há resultado.
            cidade.value = nomeCidade; // Preenche o campo editável.
            atualizarCidade(nomeCidade); // Atualiza a cidade no cabeçalho.
        } // Encerra o preenchimento da cidade.
        if (nomeBairro) bairro.value = nomeBairro; // Preenche o bairro sem apagar um valor caso a busca falhe.
        cidade.list.replaceChildren(); // Limpa sugestões antigas de cidade.
        bairro.list.replaceChildren(); // Limpa sugestões antigas de bairro.
        statusLocalizacaoConta.textContent = nomeCidade && nomeBairro
            ? "Confira a cidade e o bairro e clique em Salvar alterações." // Pede a revisão antes de gravar.
            : "Confira os campos. Complete manualmente o que não foi identificado."; // Indica quando o resultado foi parcial.
    } catch (erro) { // Diferencia acesso bloqueado de falhas de sinal ou serviço.
        statusLocalizacaoConta.textContent = erro.code === 1
            ? "Permissão bloqueada. Você pode digitar a cidade e o bairro." // Ajuda quem recusou o acesso.
            : "Não foi possível identificar sua região. Tente novamente ou digite os dados."; // Para outros erros.
    } finally { // Libera o controle em qualquer resultado.
        usarLocalizacaoConta.disabled = false; // Permite uma nova tentativa.
    } // Encerra o pedido.
}); // Encerra a configuração do botão.


/* Retorno à página anterior. */
document.querySelector("#voltar-da-conta").addEventListener("click", (evento) => { // Escuta o clique no link Voltar.
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return; // Preserva os atalhos normais do navegador.
    const podeVoltar = window.navigation?.canGoBack ?? (window.history.length > 1 && Boolean(document.referrer)); // Confere se existe uma página anterior.
    if (!podeVoltar) return; // Deixa o link abrir Notícias se a página foi aberta diretamente.
    evento.preventDefault(); // Impede que o link abra Notícias quando há uma página anterior.
    window.history.back(); // Volta preservando o histórico do navegador.
}); // Encerra a ação de voltar.

})();
