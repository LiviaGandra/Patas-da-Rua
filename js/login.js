// usado pelas páginas de login e de cadastro do doador
const formulario = document.querySelector("form[data-api]");
const mensagem = document.querySelector("#mensagem");
const confirmar = document.querySelector("#confirmar");

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.textContent = "";
    const dados = Object.fromEntries(new FormData(formulario));
    if (confirmar && confirmar.value !== dados.senha) {
        mensagem.textContent = "As senhas não são iguais.";
        return;
    }
    const botao = formulario.querySelector("button");
    botao.disabled = true;
    try {
        const usuario = await buscarJson(formulario.dataset.api, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(dados),
        });
        location.href = usuario.perfil === "doador" ? "/minha-conta.html" : "/painel/index.html";
    } catch (erro) {
        mensagem.textContent = erro.message;
        botao.disabled = false;
    }
});
