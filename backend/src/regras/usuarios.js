const bcrypt = require("bcryptjs");
const dados = require("../dados/usuarios");
const { ErroApp, invalido, texto, opcao, id, existente } = require("./validacao");

const PERFIS = ["administrador", "voluntario", "doador"];
const RODADAS = 10;
// usado quando o e-mail não existe, para o login demorar o mesmo tempo nos dois casos
const HASH_FALSO = bcrypt.hashSync("senha-inexistente", RODADAS);

function validarEmail(valor) {
    const email = texto(valor, "E-mail", { max: 160, obrigatorio: true });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw invalido("E-mail: formato inválido.");
    return email.toLowerCase();
}

async function gerarHash(senha) {
    if (typeof senha !== "string" || senha.length < 8) throw invalido("Senha: use pelo menos 8 caracteres.");
    if (Buffer.byteLength(senha) > 72) throw invalido("Senha: muito longa.");
    return bcrypt.hash(senha, RODADAS);
}

const validar = (corpo) => ({
    nome: texto(corpo.nome, "Nome", { max: 120, obrigatorio: true }),
    email: validarEmail(corpo.email),
    perfil: opcao(corpo.perfil, "Perfil", PERFIS, { obrigatorio: true }),
});

async function salvar(operacao) {
    try {
        return await operacao();
    } catch (erro) {
        if (erro.code === "23505") throw new ErroApp(409, "Já existe um usuário com esse e-mail.");
        throw erro;
    }
}

// RF01 e RN21
exports.autenticar = async (email, senha) => {
    const informado = typeof email === "string" ? email.replaceAll("\u0000", "").trim() : "";
    const usuario = await dados.buscarPorEmail(informado);
    const confere = await bcrypt.compare(typeof senha === "string" ? senha : "", usuario?.senha_hash ?? HASH_FALSO);
    if (!usuario || !confere || !usuario.ativo) throw new ErroApp(401, "E-mail ou senha incorretos, ou usuário inativo.");
    return { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil };
};

exports.buscarAtivo = async (usuarioId) => {
    const usuario = await dados.buscarPorId(usuarioId);
    return usuario?.ativo ? usuario : null;
};

exports.listar = dados.listar;

// RF03
exports.criar = async (corpo) => {
    const usuario = { ...validar(corpo), senhaHash: await gerarHash(corpo.senha) };
    return salvar(() => dados.criar(usuario));
};

// o próprio doador cria a conta pelo site; equipe só o administrador cria
exports.cadastrarDoador = (corpo) => exports.criar({ ...corpo, perfil: "doador" });

exports.atualizar = async (idTexto, corpo, logado) => {
    const usuarioId = id(idTexto);
    if (typeof corpo.ativo !== "boolean") throw invalido("Situação: opção inválida.");
    const usuario = {
        ...validar(corpo),
        ativo: corpo.ativo,
        senhaHash: corpo.senha ? await gerarHash(corpo.senha) : null,
    };
    // o administrador não pode se desativar, senão o sistema pode ficar sem nenhum
    if (usuarioId === logado.id && (!usuario.ativo || usuario.perfil !== "administrador")) {
        throw invalido("Você não pode inativar nem rebaixar o seu próprio usuário.");
    }
    return existente(await salvar(() => dados.atualizar(usuarioId, usuario)), "Usuário não encontrado.");
};
