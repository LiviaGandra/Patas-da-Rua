const banco = require("./banco");

const CAMPOS = "id, nome, email, perfil, ativo";

exports.buscarPorEmail = (email) =>
    banco.um(`SELECT ${CAMPOS}, senha_hash FROM usuarios WHERE lower(email) = lower($1)`, [email]);

exports.buscarPorId = (id) => banco.um(`SELECT ${CAMPOS} FROM usuarios WHERE id = $1`, [id]);

exports.listar = () => banco.todos(`SELECT ${CAMPOS} FROM usuarios ORDER BY ativo DESC, nome`);

exports.listarDoadores = () =>
    banco.todos("SELECT id, nome, email FROM usuarios WHERE perfil = 'doador' ORDER BY nome, id");

exports.criar = (u) =>
    banco.um(
        `INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES ($1, $2, $3, $4) RETURNING ${CAMPOS}`,
        [u.nome, u.email, u.senhaHash, u.perfil]
    );

// se não vier senha nova, mantém a atual
exports.atualizar = (id, u) =>
    banco.um(
        `UPDATE usuarios SET nome = $2, email = $3, perfil = $4, ativo = $5,
                senha_hash = COALESCE($6, senha_hash)
          WHERE id = $1 RETURNING ${CAMPOS}`,
        [id, u.nome, u.email, u.perfil, u.ativo, u.senhaHash]
    );
