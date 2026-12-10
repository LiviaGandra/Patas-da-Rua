const formCusto = document.querySelector("#form-custo");

async function listar() {
    linhas(document.querySelector("#lista"), await api("/custos"), (c) => linha(
        new Date(c.criado_em).toLocaleString("pt-BR"), moeda(c.valor), c.usuario ?? "-"), 3);
}

formCusto.addEventListener("submit", (evento) => {
    evento.preventDefault();
    comAviso(async () => {
        await api("/custos", "POST", campos(formCusto));
        formCusto.reset();
        await listar();
    });
});

comAviso(async () => {
    await iniciarPagina({ somenteAdmin: true });
    await listar();
});
