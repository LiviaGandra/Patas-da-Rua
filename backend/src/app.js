const path = require("node:path");
const express = require("express");
const helmet = require("helmet");
const session = require("express-session");
const SessaoPg = require("connect-pg-simple")(session);
const banco = require("./dados/banco");
const api = require("./rotas/api");
const { carregarUsuario, exigirEquipePagina } = require("./rotas/acesso");
const { producao, segredoSessao, raizSite, pastaUploads } = require("./config");

const app = express();
app.disable("x-powered-by");

// RNF05: em produção só aceita HTTPS
if (producao) {
    app.set("trust proxy", 1);
    app.use((req, res, next) => (req.secure ? next() : res.redirect(301, `https://${req.headers.host}${req.originalUrl}`)));
}

app.use(helmet({
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: producao ? [] : null } },
    strictTransportSecurity: producao,
}));

// site público (só essas pastas e páginas ficam acessíveis)
for (const pasta of ["css", "js", "imagens"]) {
    app.use(`/${pasta}`, express.static(path.join(raizSite, pasta)));
}
app.use("/uploads", express.static(pastaUploads, { dotfiles: "ignore" }));

const paginas = ["index", "animais", "sobre", "transparencia", "login", "cadastro", "minha-conta", "doar"];
app.get("/", (req, res) => res.sendFile("index.html", { root: raizSite }));
for (const pagina of paginas) {
    app.get(`/${pagina}.html`, (req, res) => res.sendFile(`${pagina}.html`, { root: raizSite }));
}

// a partir daqui usa sessão
app.use(session({
    name: "patas.sid",
    secret: segredoSessao,
    store: new SessaoPg({ pool: banco, tableName: "sessoes" }),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", secure: producao, maxAge: 8 * 60 * 60 * 1000 },
}));

app.use("/api", api);
app.use("/painel", carregarUsuario, exigirEquipePagina, (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
}, express.static(path.join(raizSite, "painel"), { cacheControl: false }));

app.use((req, res) => res.status(404).type("text").send("Página não encontrada."));

app.use((erro, req, res, next) => {
    if (!(erro.status >= 400 && erro.status < 500)) console.error(erro);
    res.status(erro.status || 500).type("text").send("Não foi possível abrir a página.");
});

module.exports = app;
