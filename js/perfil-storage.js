/* Preferências locais isoladas por conta; visitantes usam somente memória. */
window.criarArmazenamentoPrivado = function (id, obterStorage = () => window.localStorage) {
    const memoria = new Map();
    const chaveCompleta = chave => chave === 'conexao-segura:foto-perfil:' + id
        ? chave : 'conexao-segura:privado:' + id + ':' + chave;
    return {
        getItem(chave) {
            if (memoria.has(chave)) return memoria.get(chave);
            if (!id) return null;
            try { return obterStorage().getItem(chaveCompleta(chave)); }
            catch { return null; }
        },
        setItem(chave, valor) {
            memoria.set(chave, String(valor));
            if (id) { try { obterStorage().setItem(chaveCompleta(chave), String(valor)); } catch { /* Memória disponível até sair da página. */ } }
        },
        removeItem(chave) {
            memoria.delete(chave);
            if (id) { try { obterStorage().removeItem(chaveCompleta(chave)); } catch {} }
        },
    };
};
