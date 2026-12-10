const formMes = document.querySelector("#form-mes");
const formAnimais = document.querySelector("#form-animais");
const linkCsv = document.querySelector("#csv");

async function gerarArrecadacao() {
    const { mes } = campos(formMes);
    const { painel, doacoes } = await api(`/relatorios/arrecadacao?mes=${encodeURIComponent(mes)}`);
    document.querySelector("#resumo").textContent =
        `${nomeMes(painel.mes)}: Total ${moeda(painel.arrecadado)} | Meta: ${moeda(painel.meta)} | ` +
        `Saldo: ${moeda(painel.saldo)} (${situacaoMeta(painel)})`;
    linhas(document.querySelector("#doacoes"), doacoes, (d) => linha(
        dataBr(d.data_recebimento), FORMAS[d.forma], d.doador_nome ?? "Anônimo",
        d.observacao, moeda(d.valor)), 5);
    linkCsv.href = `/api/relatorios/arrecadacao.csv?mes=${encodeURIComponent(mes)}`;
    linkCsv.hidden = false;
}

async function gerarAnimais() {
    const { abrigados, adotados } = await api(`/relatorios/animais?${consulta(formAnimais)}`);
    document.querySelector("#t-abrigados").textContent = `Abrigados (${abrigados.length})`;
    document.querySelector("#t-adotados").textContent = `Adotados no período (${adotados.length})`;
    linhas(document.querySelector("#abrigados"), abrigados, (a) => linha(
        a.nome, ESPECIES[a.especie], SEXOS[a.sexo], dataBr(a.data_entrada)), 4);
    linhas(document.querySelector("#adotados"), adotados, (a) => linha(
        a.nome, ESPECIES[a.especie], dataBr(a.data_entrada), dataBr(a.data_saida)), 4);
}

for (const [form, gerar] of [[formMes, gerarArrecadacao], [formAnimais, gerarAnimais]]) {
    form.addEventListener("submit", (evento) => {
        evento.preventDefault();
        comAviso(gerar);
    });
}

comAviso(async () => {
    await iniciarPagina();
    formMes.elements.mes.value = hojeLocal().slice(0, 7);
    await gerarArrecadacao();
    await gerarAnimais();
});
