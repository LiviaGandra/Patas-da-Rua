const formPix = document.querySelector("#form-pix");
const mensagemPix = document.querySelector("#mensagem");
const enviado = document.querySelector("#enviado");

// doador logado não precisa digitar o nome: o Pix já vai para a conta dele
buscarJson("/api/eu")
    .then((usuario) => {
        if (usuario?.perfil !== "doador") return;
        document.querySelector("#campo-nome").hidden = true;
        document.querySelector("#convite-conta").hidden = true;
    })
    .catch(() => {});

formPix.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagemPix.textContent = "";
    const botao = formPix.querySelector("button");
    botao.disabled = true;
    try {
        const pix = await buscarJson("/api/pix", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(new FormData(formPix))),
        });
        document.querySelector("#detalhe-envio").textContent =
            `Valor: ${moeda(pix.valor)}. Agora é só aguardar a confirmação da equipe.`;
        formPix.hidden = true;
        enviado.hidden = false;
    } catch (erro) {
        mensagemPix.textContent = erro.message;
    } finally {
        botao.disabled = false;
    }
});

document.querySelector("#outro").addEventListener("click", () => {
    formPix.reset();
    formPix.hidden = false;
    enviado.hidden = true;
});
