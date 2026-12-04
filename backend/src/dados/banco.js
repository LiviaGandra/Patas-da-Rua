const { fuso } = require("../config");
const { Pool, types } = require("pg");

// DATE vem como texto "AAAA-MM-DD" e NUMERIC como número
types.setTypeParser(1082, (valor) => valor);
types.setTypeParser(1700, Number);

// a conexão usa as variáveis PG* do .env
const pool = new Pool({ options: `-c timezone=${fuso}` });

pool.on("error", (erro) => console.error("Erro na conexão com o banco:", erro.message));

pool.um = async (sql, parametros) => (await pool.query(sql, parametros)).rows[0];
pool.todos = async (sql, parametros) => (await pool.query(sql, parametros)).rows;

module.exports = pool;
