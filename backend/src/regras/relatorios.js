const dadosDoacoes = require("../dados/doacoes");
const dadosAnimais = require("../dados/animais");
const meta = require("./meta");
const { invalido, hoje, data } = require("./validacao");

// RF19
exports.arrecadacao = async (mesTexto) => {
    if (typeof mesTexto !== "string" || !/^(19|20)\d{2}-(0[1-9]|1[0-2])$/.test(mesTexto)) throw invalido("Mês: formato inválido.");
    if (mesTexto > hoje().slice(0, 7)) throw invalido("Mês: escolha o mês atual ou um anterior.");
    const mes = `${mesTexto}-01`;
    return { painel: await meta.painelDoMes(mes), doacoes: await dadosDoacoes.validasDoMes(mes) };
};

const numeroCsv = (valor) => valor.toFixed(2).replace(".", ",");
const dataCsv = (valor) => valor.split("-").reverse().join("/");

// evita que um texto começando com = + - @ vire fórmula no Excel
function celula(valor) {
    let textoCelula = String(valor ?? "");
    if (/^[=+\-@\t\r]/.test(textoCelula)) textoCelula = `'${textoCelula}`;
    return `"${textoCelula.replaceAll('"', '""')}"`;
}

exports.arrecadacaoCsv = async (mesTexto) => {
    const { painel, doacoes } = await exports.arrecadacao(mesTexto);
    const linhas = [["Data", "Forma", "Doador", "Observação", "Valor (R$)"].map(celula).join(";")];
    for (const d of doacoes) {
        linhas.push([
            dataCsv(d.data_recebimento),
            celula(d.forma === "pix" ? "Pix" : "Transferência"),
            celula(d.doador_nome ?? "Anônimo"),
            celula(d.observacao),
            numeroCsv(d.valor),
        ].join(";"));
    }
    linhas.push("");
    for (const [rotulo, valor] of [["Total arrecadado", painel.arrecadado], ["Meta", painel.meta], ["Saldo", painel.saldo]]) {
        linhas.push(`${celula(rotulo)};;;;${numeroCsv(valor)}`);
    }
    // o ﻿ no início é para o Excel abrir com acentos
    return `﻿${linhas.join("\r\n")}\r\n`;
};

// RF20
exports.animais = async (filtro) => {
    const inicio = data(filtro.inicio, "Início", { permiteFuturo: true });
    const fim = data(filtro.fim, "Fim", { permiteFuturo: true });
    if (inicio && fim && inicio > fim) throw invalido("O início do período deve vir antes do fim.");
    return {
        abrigados: await dadosAnimais.listar({ nome: null, especie: null, situacao: "abrigado" }),
        adotados: await dadosAnimais.adotadosNoPeriodo(inicio, fim),
    };
};
