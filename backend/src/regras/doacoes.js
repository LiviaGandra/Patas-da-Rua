const dados = require("../dados/doacoes");
const dadosUsuarios = require("../dados/usuarios");
const pix = require("./pix");
const { ErroApp, invalido, texto, opcao, data, positivo, id, existente } = require("./validacao");

const FORMAS = ["pix", "transferencia"];
const NAO_ENCONTRADA = "Doação não encontrada.";
const CANCELADA = "Esta doação está cancelada e não pode ser alterada.";

// a conta do doador é opcional (RN12)
async function validarDoador(valor) {
    if (valor === undefined || valor === null || valor === "") return null;
    const doador = /^\d{1,9}$/.test(String(valor)) ? await dadosUsuarios.buscarPorId(Number(valor)) : null;
    if (doador?.perfil !== "doador") throw invalido("Conta do doador: não encontrada.");
    return doador.id;
}

// RF12, RN07 e RN12
const validar = async (corpo) => ({
    valor: positivo(corpo.valor, "Valor", 9999999999),
    data_recebimento: data(corpo.data_recebimento, "Data", { obrigatorio: true }),
    forma: opcao(corpo.forma, "Forma", FORMAS, { obrigatorio: true }),
    doador_nome: texto(corpo.doador_nome, "Nome do doador", { max: 120 }),
    doador_id: await validarDoador(corpo.doador_id),
    observacao: texto(corpo.observacao, "Observação", { max: 1000 }),
});

// RF14
exports.listar = (filtro) =>
    dados.listar({
        inicio: data(filtro.inicio, "Início", { permiteFuturo: true }),
        fim: data(filtro.fim, "Fim", { permiteFuturo: true }),
        forma: opcao(filtro.forma, "Forma", FORMAS),
    });

exports.criar = async (corpo, usuario) => dados.criar(await validar(corpo), usuario.id);

// RF13
exports.atualizar = async (idTexto, corpo) => {
    const atual = existente(await dados.buscar(id(idTexto)), NAO_ENCONTRADA);
    const alterada = await dados.atualizar(atual.id, await validar(corpo));
    if (!alterada) throw new ErroApp(409, CANCELADA);
    return alterada;
};

// RF13 e RN10
exports.cancelar = async (idTexto, corpo, usuario) => {
    const atual = existente(await dados.buscar(id(idTexto)), NAO_ENCONTRADA);
    const justificativa = texto(corpo.justificativa, "Justificativa", { max: 500, obrigatorio: true });
    const cancelada = await dados.cancelar(atual.id, justificativa, usuario.id);
    if (!cancelada) throw new ErroApp(409, CANCELADA);
    return cancelada;
};

exports.listarDoadores = dadosUsuarios.listarDoadores;

// o doador logado vê só as próprias doações
exports.doDoador = async (usuario) => {
    const doacoes = await dados.doDoador(usuario.id);
    const total = doacoes.filter((d) => !d.cancelada).reduce((soma, d) => soma + d.valor, 0);
    return { total: Math.round(total * 100) / 100, doacoes, pix: await pix.doDoador(usuario.id) };
};

exports.listarMateriais = dados.listarMateriais;

// RF15
exports.criarMaterial = (corpo, usuario) =>
    dados.criarMaterial(
        {
            item: texto(corpo.item, "Item", { max: 120, obrigatorio: true }),
            quantidade: positivo(corpo.quantidade, "Quantidade", 99999999),
            data_recebimento: data(corpo.data_recebimento, "Data", { obrigatorio: true }),
        },
        usuario.id
    );
