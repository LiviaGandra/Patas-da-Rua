const dados = require("../dados/meta");
const { positivo, hoje } = require("./validacao");

const arredondar = (valor) => Math.round(valor * 100) / 100;

// RN01, RN13, RN14 e RN15
function montarPainel({ mes, animais, custo, arrecadado, meta = arredondar(animais * custo) }) {
    const semMeta = meta === 0;
    let situacao = "em_andamento";
    if (semMeta) situacao = "sem_meta";
    else if (arrecadado > meta) situacao = "superada";
    else if (arrecadado === meta) situacao = "atingida";

    return {
        mes,
        animais,
        custo,
        meta,
        arrecadado,
        falta: semMeta ? 0 : Math.max(arredondar(meta - arrecadado), 0),
        saldo: arredondar(arrecadado - meta),
        percentual: semMeta ? null : arredondar((arrecadado / meta) * 100),
        situacao,
    };
}

// RN03: roda antes de qualquer chamada da API, mas só consulta o banco uma vez por mês
let mesFechado = null;
exports.fecharMesesEncerrados = async () => {
    const mesAtual = hoje().slice(0, 7);
    if (mesFechado === mesAtual) return;
    await dados.fecharMesesEncerrados();
    mesFechado = mesAtual;
};

exports.painel = async () => montarPainel(await dados.mesCorrente());

exports.historico = async () => (await dados.historico()).map(montarPainel);

// mes no formato "AAAA-MM-01"
exports.painelDoMes = async (mes) => {
    const atual = await exports.painel();
    if (mes === atual.mes) return atual;
    const passado = (await exports.historico()).find((m) => m.mes === mes);
    return passado ?? montarPainel({ mes, animais: 0, custo: 0, arrecadado: 0 });
};

exports.listarCustos = dados.listarCustos;

// RF09 e RN05
exports.definirCusto = (corpo, usuario) =>
    dados.definirCusto(positivo(corpo.valor, "Custo médio", 99999999), usuario.id);
