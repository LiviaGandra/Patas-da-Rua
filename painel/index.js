async function atualizarPainel() {
    const painel = await api("/publico/painel");
    document.querySelector("#mes-atual").textContent = nomeMes(painel.mes);
    preencherPainel(document.querySelector(".meta-card"), painel);
}

comAviso(async () => {
    await iniciarPagina();
    await atualizarPainel();
    const pendentes = await api("/pix");
    if (pendentes.length) {
        const aviso = document.querySelector("#pix-pendentes");
        aviso.replaceChildren(`${pendentes.length} Pix aguardando aprovação. `,
            el("a", { href: "doacoes.html" }, "Ver na tela de Doações"));
        aviso.hidden = false;
    }
    linhas(document.querySelector("#historico"), await api("/publico/historico"), (m) => linha(
        nomeMes(m.mes), m.animais, moeda(m.custo), m.situacao === "sem_meta" ? "-" : moeda(m.meta),
        moeda(m.arrecadado), situacaoMeta(m)), 6);
    setInterval(() => comAviso(atualizarPainel), 15000);
});
