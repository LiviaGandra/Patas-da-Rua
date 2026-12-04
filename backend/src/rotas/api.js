const express = require("express");
const multer = require("multer");
const usuarios = require("../regras/usuarios");
const animais = require("../regras/animais");
const doacoes = require("../regras/doacoes");
const meta = require("../regras/meta");
const relatorios = require("../regras/relatorios");
const pix = require("../regras/pix");
const { ErroApp } = require("../regras/validacao");
const { carregarUsuario, exigirLogin, exigirAdmin, exigirEquipe } = require("./acesso");

const api = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

api.use(express.json({ limit: "50kb" }));
api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    req.body ??= {};
    next();
});
// RN03: fecha a meta dos meses que já acabaram antes de qualquer operação
api.use(async (req, res, next) => {
    await meta.fecharMesesEncerrados();
    next();
});
api.use(carregarUsuario);

// rotas públicas (RF17 e RN16: só totais, sem doadores)
api.get("/publico/painel", async (req, res) => res.json(await meta.painel()));
api.get("/publico/historico", async (req, res) => res.json(await meta.historico()));
api.get("/publico/animais", async (req, res) => res.json(await animais.listarPublico()));

// evita que alguém encha a lista de Pix pendentes: no máximo 10 envios por hora
const enviosPix = new Map();
function limitarEnvios(req, res, next) {
    const agora = Date.now();
    const recentes = (enviosPix.get(req.ip) ?? []).filter((hora) => agora - hora < 60 * 60 * 1000);
    if (recentes.length >= 10) throw new ErroApp(429, "Muitos envios seguidos. Tente de novo mais tarde.");
    enviosPix.set(req.ip, [...recentes, agora]);
    next();
}

api.post("/pix", limitarEnvios, async (req, res) => res.status(201).json(await pix.enviar(req.body, req.usuario)));

// login, cadastro do doador e logout
async function iniciarSessao(req, usuario) {
    await new Promise((ok, falha) => req.session.regenerate((erro) => (erro ? falha(erro) : ok())));
    req.session.usuarioId = usuario.id;
}

api.post("/login", async (req, res) => {
    const usuario = await usuarios.autenticar(req.body.email, req.body.senha);
    await iniciarSessao(req, usuario);
    res.json(usuario);
});

// devolve null quando ninguém está logado
api.get("/eu", (req, res) => res.json(req.usuario));

api.post("/cadastro", async (req, res) => {
    const usuario = await usuarios.cadastrarDoador(req.body);
    await iniciarSessao(req, usuario);
    res.status(201).json(usuario);
});

api.post("/logout", async (req, res) => {
    await new Promise((ok, falha) => req.session.destroy((erro) => (erro ? falha(erro) : ok())));
    res.clearCookie("patas.sid").sendStatus(204);
});

// a partir daqui precisa estar logado
api.use(exigirLogin);

api.get("/minhas-doacoes", async (req, res) => res.json(await doacoes.doDoador(req.usuario)));

// a partir daqui só a equipe (administrador e voluntário)
api.use(exigirEquipe);

api.get("/animais", async (req, res) => res.json(await animais.listar(req.query)));
api.post("/animais", async (req, res) => res.status(201).json(await animais.criar(req.body, req.usuario)));
api.put("/animais/:id", async (req, res) => res.json(await animais.atualizar(req.params.id, req.body)));
api.patch("/animais/:id/situacao", async (req, res) => res.json(await animais.mudarSituacao(req.params.id, req.body)));
api.post("/animais/:id/foto", upload.single("foto"), async (req, res) =>
    res.json(await animais.salvarFoto(req.params.id, req.file)));
api.delete("/animais/:id", exigirAdmin, async (req, res) => {
    await animais.excluir(req.params.id);
    res.sendStatus(204);
});

api.get("/doacoes", async (req, res) => res.json(await doacoes.listar(req.query)));
api.post("/doacoes", async (req, res) => res.status(201).json(await doacoes.criar(req.body, req.usuario)));
api.put("/doacoes/:id", async (req, res) => res.json(await doacoes.atualizar(req.params.id, req.body)));
api.post("/doacoes/:id/cancelamento", exigirAdmin, async (req, res) =>
    res.json(await doacoes.cancelar(req.params.id, req.body, req.usuario)));

api.get("/pix", async (req, res) => res.json(await pix.pendentes()));
api.post("/pix/:id/aprovacao", async (req, res) => res.json(await pix.aprovar(req.params.id, req.usuario)));
api.post("/pix/:id/recusa", async (req, res) => res.json(await pix.recusar(req.params.id, req.body, req.usuario)));

api.get("/doadores", async (req, res) => res.json(await doacoes.listarDoadores()));

api.get("/doacoes-materiais", async (req, res) => res.json(await doacoes.listarMateriais()));
api.post("/doacoes-materiais", async (req, res) =>
    res.status(201).json(await doacoes.criarMaterial(req.body, req.usuario)));

api.get("/custos", async (req, res) => res.json(await meta.listarCustos()));
api.post("/custos", exigirAdmin, async (req, res) =>
    res.status(201).json(await meta.definirCusto(req.body, req.usuario)));

api.get("/relatorios/arrecadacao", async (req, res) => res.json(await relatorios.arrecadacao(req.query.mes)));
api.get("/relatorios/arrecadacao.csv", async (req, res) => {
    const csv = await relatorios.arrecadacaoCsv(req.query.mes);
    res.attachment(`arrecadacao-${req.query.mes}.csv`).type("text/csv").send(csv);
});
api.get("/relatorios/animais", async (req, res) => res.json(await relatorios.animais(req.query)));

api.get("/usuarios", exigirAdmin, async (req, res) => res.json(await usuarios.listar()));
api.post("/usuarios", exigirAdmin, async (req, res) => res.status(201).json(await usuarios.criar(req.body)));
api.put("/usuarios/:id", exigirAdmin, async (req, res) =>
    res.json(await usuarios.atualizar(req.params.id, req.body, req.usuario)));

api.use(() => {
    throw new ErroApp(404, "Rota não encontrada.");
});

api.use((erro, req, res, next) => {
    if (erro instanceof multer.MulterError) {
        const grande = erro.code === "LIMIT_FILE_SIZE";
        return res.status(400).json({ erro: grande ? "Foto: o arquivo deve ter no máximo 5 MB." : "Foto: envio inválido." });
    }
    if (erro instanceof ErroApp) return res.status(erro.status).json({ erro: erro.message });
    if (erro.status >= 400 && erro.status < 500) return res.status(erro.status).json({ erro: "Requisição inválida." });
    console.error(erro);
    res.status(500).json({ erro: "Erro interno. Tente novamente." });
});

module.exports = api;
