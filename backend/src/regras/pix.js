const dados = require("../dados/pix");
const { ErroApp, texto, positivo, id } = require("./validacao");

// qualquer pessoa envia; se for um doador logado, o Pix fica ligado à conta dele
exports.enviar = (corpo, usuario) =>
    dados.criar({
        valor: positivo(corpo.valor, "Valor", 1000000),
        doador_nome: texto(corpo.doador_nome, "Nome", { max: 120 }),
        doador_id: usuario?.perfil === "doador" ? usuario.id : null,
    });

exports.pendentes = dados.pendentes;

exports.aprovar = async (idTexto, usuario) => {
    const doacao = await dados.aprovar(id(idTexto), usuario.id);
    if (!doacao) throw new ErroApp(409, "Este Pix não está mais pendente.");
    return doacao;
};

// RN10: o Pix recusado fica guardado com o motivo e quem recusou
exports.recusar = async (idTexto, corpo, usuario) => {
    const motivo = texto(corpo.motivo, "Motivo", { max: 500, obrigatorio: true });
    const pix = await dados.recusar(id(idTexto), motivo, usuario.id);
    if (!pix) throw new ErroApp(409, "Este Pix não está mais pendente.");
    return pix;
};

exports.doDoador = dados.doDoador;
