const aviso = document.querySelector("#aviso");

async function carregarConta() {
    try {
        const usuario = await buscarJson("/api/eu");
        if (!usuario) {
            location.href = "/login.html";
            return;
        }
        if (usuario.perfil !== "doador") {
            location.href = "/painel/index.html";
            return;
        }
        document.querySelector("#nome-doador").textContent = usuario.nome;
        const { total, doacoes, pix } = await buscarJson("/api/minhas-doacoes");
        document.querySelector("#total-doado").textContent = moeda(total);
        // Pix ainda não aprovados aparecem primeiro
        const linhasConta = [
            ...pix.map((p) => [p.data_envio, p.valor, "Pix",
                p.situacao === "pendente" ? "Aguardando confirmação" : "Recusado"]),
            ...doacoes.map((d) => [d.data_recebimento, d.valor, FORMAS[d.forma],
                d.cancelada ? "Cancelada" : "Confirmada"]),
        ];
        document.querySelector("#doacoes").replaceChildren(...(linhasConta.length
            ? linhasConta.map(([data, valor, forma, situacao]) => el("tr", {},
                el("td", {}, dataBr(data)),
                el("td", {}, moeda(valor)),
                el("td", {}, forma),
                el("td", {}, situacao)))
            : [el("tr", {}, el("td", { colspan: 4 }, "Nenhuma doação ligada à sua conta ainda."))]));
    } catch (erro) {
        if (erro.status === 401) location.href = "/login.html";
        else aviso.textContent = erro.message;
    }
}

document.querySelector("#sair").addEventListener("click", async () => {
    await buscarJson("/api/logout", { method: "POST" }).catch(() => {});
    location.href = "/index.html";
});

carregarConta();
