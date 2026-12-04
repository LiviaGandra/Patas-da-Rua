// npm run db:backup: salva o banco em backend/backups (RNF09) e guarda só os 14 últimos
require("../src/config");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const MANTER = 14;
const pasta = path.join(__dirname, "..", "backups");
fs.mkdirSync(pasta, { recursive: true });

const pgDump = process.env.PG_BIN ? path.join(process.env.PG_BIN, "pg_dump") : "pg_dump";
const destino = path.join(pasta, `patas-${new Date().toISOString().replace(/[:.]/g, "-")}.dump`);

const resultado = spawnSync(pgDump, ["--format=custom", `--file=${destino}`], { stdio: "inherit" });
if (resultado.error || resultado.status !== 0) {
    console.error("Falha no backup:", resultado.error?.message ?? `pg_dump terminou com código ${resultado.status}`);
    fs.rmSync(destino, { force: true });
    process.exit(1);
}

const antigos = fs.readdirSync(pasta).filter((n) => /^patas-.*\.dump$/.test(n)).sort().slice(0, -MANTER);
for (const nome of antigos) fs.rmSync(path.join(pasta, nome));
console.log(`Backup salvo em ${destino}`);
