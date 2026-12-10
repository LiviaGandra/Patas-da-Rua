const usuarios = require("../regras/usuarios");
const { ErroApp } = require("../regras/validacao");

// busca o usuário em toda requisição, assim quem for inativado perde o acesso na hora (RN21)
async function carregarUsuario(req, res, next) {
    req.usuario = req.session.usuarioId ? await usuarios.buscarAtivo(req.session.usuarioId) : null;
    next();
}

function exigirLogin(req, res, next) {
    if (!req.usuario) throw new ErroApp(401, "Faça login para continuar.");
    next();
}

function exigirAdmin(req, res, next) {
    if (req.usuario?.perfil !== "administrador") throw new ErroApp(403, "Apenas o administrador pode fazer isso.");
    next();
}

const ehEquipe = (usuario) => usuario?.perfil === "administrador" || usuario?.perfil === "voluntario";

// doador logado não acessa nada da equipe
function exigirEquipe(req, res, next) {
    if (!ehEquipe(req.usuario)) throw new ErroApp(403, "Área restrita à equipe da ONG.");
    next();
}

// RNF03: páginas internas sem login voltam para o login
function exigirEquipePagina(req, res, next) {
    if (!req.usuario) return res.redirect("/login.html");
    if (!ehEquipe(req.usuario)) return res.redirect("/minha-conta.html");
    next();
}

module.exports = { carregarUsuario, exigirLogin, exigirAdmin, exigirEquipe, exigirEquipePagina };
