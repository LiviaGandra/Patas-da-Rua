const cardMeta = document.querySelector(".meta-card");
const aviso = document.querySelector("#aviso");

async function atualizarPainel() {
    try {
        const painel = await buscarJson("/api/publico/painel");
        document.querySelector("#mes-atual").textContent = nomeMes(painel.mes);
        document.querySelector("#total-animais").textContent = painel.animais;
        preencherPainel(cardMeta, painel);
        aviso.textContent = "";
    } catch {
        aviso.textContent = "Não foi possível atualizar os dados agora.";
    }
}

async function carregarHistorico() {
    const corpo = document.querySelector("#historico");
    try {
        const meses = await buscarJson("/api/publico/historico");
        corpo.replaceChildren(...(meses.length
            ? meses.map((m) => el("tr", {},
                el("td", {}, nomeMes(m.mes)),
                el("td", {}, m.situacao === "sem_meta" ? "-" : moeda(m.meta)),
                el("td", {}, moeda(m.arrecadado)),
                el("td", {}, situacaoMeta(m))))
            : [el("tr", {}, el("td", { colspan: 4 }, "Ainda não há meses encerrados."))]));
    } catch {
        corpo.replaceChildren(el("tr", {}, el("td", { colspan: 4 }, "Não foi possível carregar o histórico.")));
    }
}

atualizarPainel();
carregarHistorico();
setInterval(atualizarPainel, 15000);
