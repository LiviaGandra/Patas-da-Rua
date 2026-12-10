const PERFIS = { administrador: "Administrador", voluntario: "Voluntário", doador: "Doador" };
const dialogoUsuario = document.querySelector("#dialogo-usuario");
let selecionado = null;

function abrirUsuario(usuario) {
    selecionado = usuario;
    document.querySelector("#titulo-usuario").textContent = usuario ? `Editar ${usuario.nome}` : "Cadastrar usuário";
    document.querySelector("#rotulo-senha").textContent = usuario
        ? "Nova senha (deixe em branco para manter)"
        : "Senha * (mínimo 8 caracteres)";
    document.querySelector("#senha").required = !usuario;
    // usuário novo sempre começa ativo
    document.querySelector("#ativo").disabled = !usuario;
    abrirDialogo(dialogoUsuario, usuario ? { ...usuario, ativo: usuario.ativo ? "sim" : "nao" } : {});
}

async function listar() {
    linhas(document.querySelector("#lista"), await api("/usuarios"), (u) => linha(
        u.nome, u.email, PERFIS[u.perfil],
        u.ativo ? "Ativo" : "Inativo", botao("Editar", () => abrirUsuario(u), u.nome)), 5);
}

aoSalvar(dialogoUsuario, async (dados) => {
    const corpo = { ...dados, ativo: dados.ativo !== "nao" };
    if (selecionado) await api(`/usuarios/${selecionado.id}`, "PUT", corpo);
    else await api("/usuarios", "POST", corpo);
    await listar();
});

document.querySelector("#novo").addEventListener("click", () => abrirUsuario(null));

comAviso(async () => {
    await iniciarPagina({ somenteAdmin: true });
    await listar();
});
