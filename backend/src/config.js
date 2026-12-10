const path = require("node:path");

try {
    process.loadEnvFile(path.join(__dirname, "..", ".env"));
} catch (erro) {
    if (erro.code !== "ENOENT") throw erro;
}

module.exports = {
    porta: Number(process.env.PORT) || 3000,
    producao: process.env.NODE_ENV === "production",
    segredoSessao: process.env.SESSION_SECRET,
    fuso: "America/Sao_Paulo",
    raizSite: path.join(__dirname, "..", ".."),
    pastaUploads: path.join(__dirname, "..", "uploads"),
};
