const filtro = document.querySelector("#filtro");
const dialogoDoacao = document.querySelector("#dialogo-doacao");
const dialogoCancelar = document.querySelector("#dialogo-cancelar");
const dialogoMaterial = document.querySelector("#dialogo-material");
const dialogoRecusar = document.querySelector("#dialogo-recusar");
let admin = false;
let selecionada = null;

function abrirDoacao(doacao) {
    selecionada = doacao;
    document.querySelector("#titulo-doacao").textContent = doacao ? "Editar doação" : "Registrar doação";
    abrirDialogo(dialogoDoacao, doacao ?? {});
}

function abrirCancelamento(doacao) {
    selecionada = doacao;
    abrirDialogo(dialogoCancelar);
}

function linhaDoacao(d) {
    const descricao = `${moeda(d.valor)} em ${dataBr(d.data_recebimento)}`;
    const cancelada = Boolean(d.cancelada_em);
    const tr = linha(
        dataBr(d.data_recebimento), moeda(d.valor), FORMAS[d.forma], d.doador_nome ?? d.doador_conta ?? "Anônimo", d.observacao,
        cancelada ? `Cancelada por ${d.cancelada_por_nome}: ${d.justificativa}` : "Válida",
        cancelada ? "" : el("div", { class: "acoes" },
            botao("Editar", () => abrirDoacao(d), descricao),
            admin ? botao("Cancelar", () => abrirCancelamento(d), descricao) : null));
    if (cancelada) tr.className = "cancelada";
    return tr;
}

async function listar() {
    linhas(document.querySelector("#lista"), await api(`/doacoes?${consulta(filtro)}`), linhaDoacao, 7);
}

async function aprovarPix(pix) {
    if (!confirm(`Aprovar o Pix de ${moeda(pix.valor)}? Ele vira uma doação e entra na meta.`)) return;
    await api(`/pix/${pix.id}/aprovacao`, "POST");
    await listarPix();
    await listar();
}

async function listarPix() {
    linhas(document.querySelector("#pix"), await api("/pix"), (p) => {
        const descricao = `Pix de ${moeda(p.valor)} em ${dataBr(p.data_envio)}`;
        return linha(dataBr(p.data_envio), moeda(p.valor), p.doador_nome ?? "Anônimo",
            el("div", { class: "acoes" },
                botao("Aprovar", () => comAviso(() => aprovarPix(p)), descricao),
                botao("Recusar", () => {
                    selecionada = p;
                    abrirDialogo(dialogoRecusar);
                }, descricao)));
    }, 4);
}

async function carregarDoadores() {
    const doadores = await api("/doadores");
    document.querySelector("#doador-conta").append(
        ...doadores.map((d) => el("option", { value: d.id }, `${d.nome} (${d.email})`)));
}

async function listarMateriais() {
    linhas(document.querySelector("#materiais"), await api("/doacoes-materiais"), (m) => linha(
        dataBr(m.data_recebimento), m.item, m.quantidade.toLocaleString("pt-BR")), 3);
}

aoSalvar(dialogoDoacao, async (dados) => {
    if (selecionada) await api(`/doacoes/${selecionada.id}`, "PUT", dados);
    else await api("/doacoes", "POST", dados);
    await listar();
});

aoSalvar(dialogoCancelar, async (dados) => {
    await api(`/doacoes/${selecionada.id}/cancelamento`, "POST", dados);
    await listar();
});

aoSalvar(dialogoRecusar, async (dados) => {
    await api(`/pix/${selecionada.id}/recusa`, "POST", dados);
    await listarPix();
});

aoSalvar(dialogoMaterial, async (dados) => {
    await api("/doacoes-materiais", "POST", dados);
    await listarMateriais();
});

document.querySelector("#nova").addEventListener("click", () => abrirDoacao(null));
document.querySelector("#novo-material").addEventListener("click", () => abrirDialogo(dialogoMaterial));
filtro.addEventListener("submit", (evento) => {
    evento.preventDefault();
    comAviso(listar);
});

comAviso(async () => {
    ({ admin } = await iniciarPagina());
    await carregarDoadores();
    await listarPix();
    await listar();
    await listarMateriais();
});
