// funções comuns das páginas do painel

const avisoPagina = document.querySelector("#aviso");

async function api(url, metodo = "GET", corpo) {
    const opcoes = { method: metodo };
    if (corpo instanceof FormData) opcoes.body = corpo;
    else if (corpo) {
        opcoes.headers = { "Content-Type": "application/json" };
        opcoes.body = JSON.stringify(corpo);
    }
    try {
        return await buscarJson(`/api${url}`, opcoes);
    } catch (erro) {
        if (erro.status === 401) location.href = "/login.html";
        throw erro;
    }
}

// executa a ação e, se der erro, mostra a mensagem na página
async function comAviso(acao) {
    avisoPagina.textContent = "";
    try {
        await acao();
    } catch (erro) {
        avisoPagina.textContent = erro.message;
    }
}

const campos = (form) => Object.fromEntries(new FormData(form));

function consulta(form) {
    const preenchidos = Object.entries(campos(form)).filter(([, valor]) => valor);
    return new URLSearchParams(preenchidos).toString();
}

function hojeLocal() {
    const agora = new Date();
    agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
    return agora.toISOString().slice(0, 10);
}

function botao(rotulo, acao, descricao) {
    return el("button", { type: "button", class: "botao-acao", "aria-label": `${rotulo}: ${descricao}`, onclick: acao }, rotulo);
}

function linhas(corpo, registros, criarLinha, colunas) {
    corpo.replaceChildren(...(registros.length
        ? registros.map(criarLinha)
        : [el("tr", {}, el("td", { colspan: colunas }, "Nenhum registro encontrado."))]));
}

const linha = (...celulas) => el("tr", {}, ...celulas.map((c) => el("td", {}, c ?? "")));

// abre o formulário já preenchido com os valores
function abrirDialogo(dialogo, valores = {}) {
    const form = dialogo.querySelector("form");
    form.reset();
    form.querySelector(".mensagem-erro").textContent = "";
    for (const entrada of form.querySelectorAll("[data-ate-hoje]")) {
        entrada.max = hojeLocal();
        entrada.value = hojeLocal();
    }
    for (const [nome, valor] of Object.entries(valores)) {
        if (form.elements[nome]) form.elements[nome].value = valor ?? "";
    }
    dialogo.showModal();
}

function aoSalvar(dialogo, salvar) {
    const form = dialogo.querySelector("form");
    const erroForm = form.querySelector(".mensagem-erro");
    form.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        const enviar = evento.submitter ?? form.querySelector("button");
        enviar.disabled = true;
        erroForm.textContent = "";
        try {
            await salvar(campos(form), form);
            dialogo.close();
        } catch (erro) {
            erroForm.textContent = erro.message;
        } finally {
            enviar.disabled = false;
        }
    });
    form.querySelector("[data-fechar]").addEventListener("click", () => dialogo.close());
}

async function iniciarPagina({ somenteAdmin = false } = {}) {
    const usuario = await api("/eu");
    if (!usuario) {
        location.href = "/login.html";
        throw new Error("Faça login para continuar.");
    }
    const admin = usuario.perfil === "administrador";
    if (somenteAdmin && !admin) {
        location.href = "index.html";
        throw new Error("Página restrita ao administrador.");
    }
    const paginas = [
        ["index.html", "Painel"], ["animais.html", "Animais"], ["doacoes.html", "Doações"], ["relatorios.html", "Relatórios"],
        ...(admin ? [["custo.html", "Custo médio"], ["usuarios.html", "Usuários"]] : []),
    ];
    const atual = location.pathname.split("/").pop() || "index.html";

    const sair = el("button", {
        type: "button",
        class: "botao-acao",
        onclick: () => comAviso(async () => {
            await api("/logout", "POST");
            location.href = "/index.html";
        }),
    }, `Sair (${usuario.nome})`);

    document.querySelector("#cabecalho").replaceChildren(
        el("a", { class: "logo", href: "/index.html" }, "🐾 Patas da Rua"),
        el("nav", { "aria-label": "Painel" }, ...paginas.map(([href, rotulo]) =>
            el("a", { href, "aria-current": href === atual ? "page" : null }, rotulo))),
        sair);
    return { usuario, admin };
}
