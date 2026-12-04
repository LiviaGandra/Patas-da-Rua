// npm run criar-admin: cadastra um administrador para o primeiro acesso
const readline = require("node:readline");
const banco = require("../src/dados/banco");
const usuarios = require("../src/regras/usuarios");

async function principal() {
    const terminal = readline.createInterface({ input: process.stdin });
    const respostas = terminal[Symbol.asyncIterator]();
    const perguntar = async (texto) => {
        process.stdout.write(texto);
        return (await respostas.next()).value ?? "";
    };
    const nome = await perguntar("Nome: ");
    const email = await perguntar("E-mail: ");
    const senha = await perguntar("Senha (mínimo 8 caracteres, aparece na tela): ");
    terminal.close();
    const criado = await usuarios.criar({ nome, email, senha, perfil: "administrador" });
    console.log(`Administrador ${criado.email} criado.`);
}

principal()
    .catch((erro) => {
        console.error("Falha:", erro.message);
        process.exitCode = 1;
    })
    .finally(() => banco.end());
