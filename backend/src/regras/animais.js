const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const { pastaUploads } = require("../config");
const dados = require("../dados/animais");
const { ErroApp, invalido, texto, opcao, data, id, existente } = require("./validacao");

const ESPECIES = ["cao", "gato"];
const SITUACOES = ["abrigado", "adotado", "outro"];
const NAO_ENCONTRADO = "Animal não encontrado.";

// RF04 e RN17
const validar = (corpo) => ({
    nome: texto(corpo.nome, "Nome ou identificação", { max: 80, obrigatorio: true }),
    especie: opcao(corpo.especie, "Espécie", ESPECIES, { obrigatorio: true }),
    sexo: opcao(corpo.sexo, "Sexo", ["macho", "femea"]),
    idade_aproximada: texto(corpo.idade_aproximada, "Idade aproximada", { max: 40 }),
    data_entrada: data(corpo.data_entrada, "Data de entrada", { obrigatorio: true }),
    observacoes: texto(corpo.observacoes, "Observações", { max: 2000 }),
});

function conferirDatas(entrada, saida) {
    if (saida && saida < entrada) throw invalido("A data de saída não pode ser anterior à data de entrada.");
}

// RF06
exports.listar = (filtro) =>
    dados.listar({
        nome: texto(filtro.nome, "Nome", { max: 80 }),
        especie: opcao(filtro.especie, "Espécie", ESPECIES),
        situacao: opcao(filtro.situacao, "Situação", SITUACOES),
    });

exports.listarPublico = dados.listarPublico;

exports.criar = (corpo, usuario) => dados.criar(validar(corpo), usuario.id);

exports.atualizar = async (idTexto, corpo) => {
    const atual = existente(await dados.buscar(id(idTexto)), NAO_ENCONTRADO);
    const animal = validar(corpo);
    conferirDatas(animal.data_entrada, atual.data_saida);
    return dados.atualizar(atual.id, animal);
};

// RF07 e RN18
exports.mudarSituacao = async (idTexto, corpo) => {
    const atual = existente(await dados.buscar(id(idTexto)), NAO_ENCONTRADO);
    const situacao = opcao(corpo.situacao, "Situação", SITUACOES, { obrigatorio: true });
    const saida = situacao === "abrigado" ? null : data(corpo.data_saida, "Data de saída", { obrigatorio: true });
    conferirDatas(atual.data_entrada, saida);
    return dados.mudarSituacao(atual.id, situacao, saida);
};

async function apagarFoto(foto) {
    if (!foto?.startsWith("/uploads/")) return;
    await fs.rm(path.join(pastaUploads, path.basename(foto)), { force: true });
}

// confere os primeiros bytes do arquivo para saber se é mesmo uma imagem
function extensaoDaImagem(conteudo) {
    if (conteudo.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return ".jpg";
    if (conteudo.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ".png";
    if (conteudo.toString("latin1", 0, 4) === "RIFF" && conteudo.toString("latin1", 8, 12) === "WEBP") return ".webp";
    throw invalido("Foto: envie uma imagem JPG, PNG ou WebP.");
}

exports.salvarFoto = async (idTexto, arquivo) => {
    const atual = existente(await dados.buscar(id(idTexto)), NAO_ENCONTRADO);
    if (!arquivo) throw invalido("Foto: nenhum arquivo enviado.");
    const nome = crypto.randomUUID() + extensaoDaImagem(arquivo.buffer);
    await fs.writeFile(path.join(pastaUploads, nome), arquivo.buffer);
    const animal = await dados.mudarFoto(atual.id, `/uploads/${nome}`);
    await apagarFoto(atual.foto);
    return animal;
};

// RF08 e RN19
exports.excluir = async (idTexto) => {
    const atual = existente(await dados.buscar(id(idTexto)), NAO_ENCONTRADO);
    if (!(await dados.excluirAbrigado(atual.id))) {
        throw new ErroApp(409, "Animais que já saíram do abrigo não podem ser excluídos; o histórico é mantido.");
    }
    await apagarFoto(atual.foto);
};
