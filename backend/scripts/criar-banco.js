// npm run db:setup: cria o banco e as tabelas que ainda não existem (não apaga nada)
require("../src/config");
const fs = require("node:fs");
const path = require("node:path");
const { Client, escapeIdentifier } = require("pg");

async function principal() {
    const nome = process.env.PGDATABASE;
    if (!nome) throw new Error("Defina PGDATABASE no arquivo backend/.env.");

    const servidor = new Client({ database: "postgres" });
    await servidor.connect();
    const existe = await servidor.query("SELECT 1 FROM pg_database WHERE datname = $1", [nome]);
    if (!existe.rowCount) await servidor.query(`CREATE DATABASE ${escapeIdentifier(nome)}`);
    await servidor.end();

    const banco = new Client();
    await banco.connect();
    await banco.query(fs.readFileSync(path.join(__dirname, "..", "db", "schema.sql"), "utf8"));
    await banco.end();
    console.log(`Banco "${nome}" pronto.`);
}

principal().catch((erro) => {
    console.error("Falha ao preparar o banco:", erro.message);
    process.exitCode = 1;
});
