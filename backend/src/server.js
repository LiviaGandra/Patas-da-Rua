const { porta, segredoSessao } = require("./config");

if (!segredoSessao) {
    console.error("Defina SESSION_SECRET no arquivo backend/.env (veja .env.example).");
    process.exit(1);
}

const app = require("./app");

app.listen(porta, (erro) => {
    if (erro) {
        console.error(`Não foi possível abrir a porta ${porta}:`, erro.message);
        process.exit(1);
    }
    console.log(`Patas da Rua em http://localhost:${porta}`);
});
