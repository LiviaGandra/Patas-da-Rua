const { fuso } = require("../config");

class ErroApp extends Error {
    constructor(status, mensagem) {
        super(mensagem);
        this.status = status;
    }
}

const invalido = (mensagem) => new ErroApp(400, mensagem);

// Data de hoje no Brasil, como "AAAA-MM-DD".
const hoje = () => new Intl.DateTimeFormat("sv-SE", { timeZone: fuso }).format(new Date());

function texto(valor, rotulo, { max, obrigatorio = false }) {
    if (valor !== undefined && valor !== null && typeof valor !== "string") throw invalido(`${rotulo}: valor inválido.`);
    const limpo = (valor ?? "").replaceAll("\u0000", "").trim();
    if (!limpo) {
        if (obrigatorio) throw invalido(`${rotulo}: preenchimento obrigatório.`);
        return null;
    }
    if (limpo.length > max) throw invalido(`${rotulo}: use no máximo ${max} caracteres.`);
    return limpo;
}

function opcao(valor, rotulo, permitidos, { obrigatorio = false } = {}) {
    const limpo = texto(valor, rotulo, { max: 40, obrigatorio });
    if (limpo !== null && !permitidos.includes(limpo)) throw invalido(`${rotulo}: opção inválida.`);
    return limpo;
}

function data(valor, rotulo, { obrigatorio = false, permiteFuturo = false } = {}) {
    const limpo = texto(valor, rotulo, { max: 10, obrigatorio });
    if (limpo === null) return null;
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(limpo);
    const existe = partes && new Date(`${limpo}T00:00:00Z`);
    if (!existe || Number.isNaN(existe.getTime()) || existe.toISOString().slice(0, 10) !== limpo || partes[1] < "1900") {
        throw invalido(`${rotulo}: data inválida.`);
    }
    if (!permiteFuturo && limpo > hoje()) throw invalido(`${rotulo}: a data não pode ser futura.`);
    return limpo;
}

// Aceita número ou texto com ponto decimal, com até duas casas.
function positivo(valor, rotulo, maximo) {
    const bruto = String(valor ?? "").trim();
    if (!/^\d{1,10}(\.\d{1,2})?$/.test(bruto)) throw invalido(`${rotulo}: informe um número com até 2 casas decimais.`);
    const numero = Number(bruto);
    if (numero <= 0) throw invalido(`${rotulo}: o valor deve ser maior que zero.`);
    if (numero > maximo) throw invalido(`${rotulo}: valor acima do permitido.`);
    return numero;
}

function id(valor) {
    if (!/^\d{1,9}$/.test(valor)) throw new ErroApp(404, "Registro não encontrado.");
    return Number(valor);
}

function existente(registro, mensagem = "Registro não encontrado.") {
    if (!registro) throw new ErroApp(404, mensagem);
    return registro;
}

module.exports = { ErroApp, invalido, hoje, texto, opcao, data, positivo, id, existente };
