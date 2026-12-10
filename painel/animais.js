const SITUACOES = { abrigado: "Abrigado", adotado: "Adotado", outro: "Outro motivo" };
const filtro = document.querySelector("#filtro");
const dialogoAnimal = document.querySelector("#dialogo-animal");
const dialogoSituacao = document.querySelector("#dialogo-situacao");
const campoSituacao = document.querySelector("#situacao");
const campoSaida = document.querySelector("#saida");
let admin = false;
let selecionado = null;

function abrirAnimal(animal) {
    selecionado = animal;
    document.querySelector("#titulo-animal").textContent = animal ? `Editar ${animal.nome}` : "Cadastrar animal";
    // o campo de arquivo não pode ser preenchido, então a foto fica de fora
    const { foto, ...valores } = animal ?? {};
    abrirDialogo(dialogoAnimal, valores);
}

function ajustarSaida() {
    const saiu = campoSituacao.value !== "abrigado";
    document.querySelector("#campo-saida").hidden = !saiu;
    campoSaida.required = saiu;
}

function abrirSituacao(animal) {
    selecionado = animal;
    document.querySelector("#titulo-situacao").textContent = `Situação de ${animal.nome}`;
    const valores = { situacao: animal.situacao };
    // sem data de saída, o campo fica com a data de hoje
    if (animal.data_saida) valores.data_saida = animal.data_saida;
    abrirDialogo(dialogoSituacao, valores);
    ajustarSaida();
}

async function excluir(animal) {
    if (!confirm(`Excluir o cadastro de ${animal.nome}? Use apenas para cadastros feitos por engano.`)) return;
    await api(`/animais/${animal.id}`, "DELETE");
    await listar();
}

async function listar() {
    const animais = await api(`/animais?${consulta(filtro)}`);
    linhas(document.querySelector("#lista"), animais, (a) => linha(
        a.nome, ESPECIES[a.especie], SEXOS[a.sexo], a.idade_aproximada, dataBr(a.data_entrada),
        SITUACOES[a.situacao], dataBr(a.data_saida),
        el("div", { class: "acoes" },
            botao("Editar", () => abrirAnimal(a), a.nome),
            botao("Situação", () => abrirSituacao(a), a.nome),
            admin && a.situacao === "abrigado" ? botao("Excluir", () => comAviso(() => excluir(a)), a.nome) : null)), 8);
}

aoSalvar(dialogoAnimal, async ({ foto, ...dados }) => {
    // guarda o animal salvo: se a foto der erro, o próximo "Salvar" edita em vez de criar outro
    selecionado = selecionado
        ? await api(`/animais/${selecionado.id}`, "PUT", dados)
        : await api("/animais", "POST", dados);
    await listar();
    if (foto.size) {
        const envio = new FormData();
        envio.append("foto", foto);
        await api(`/animais/${selecionado.id}/foto`, "POST", envio);
        await listar();
    }
});

aoSalvar(dialogoSituacao, async (dados) => {
    await api(`/animais/${selecionado.id}/situacao`, "PATCH", dados);
    await listar();
});

campoSituacao.addEventListener("change", ajustarSaida);
document.querySelector("#novo").addEventListener("click", () => abrirAnimal(null));
filtro.addEventListener("submit", (evento) => {
    evento.preventDefault();
    comAviso(listar);
});

comAviso(async () => {
    ({ admin } = await iniciarPagina());
    await listar();
});
