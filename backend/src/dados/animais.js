const banco = require("./banco");

exports.listar = ({ nome, especie, situacao }) =>
    banco.todos(
        `SELECT * FROM animais
          WHERE ($1::text IS NULL OR strpos(lower(nome), lower($1)) > 0)
            AND ($2::text IS NULL OR especie = $2)
            AND ($3::text IS NULL OR situacao = $3)
          ORDER BY nome, id`,
        [nome, especie, situacao]
    );

// página pública: sem as observações
exports.listarPublico = () =>
    banco.todos(
        `SELECT id, nome, especie, sexo, idade_aproximada, foto
           FROM animais WHERE situacao = 'abrigado' ORDER BY nome, id`
    );

exports.buscar = (id) => banco.um("SELECT * FROM animais WHERE id = $1", [id]);

exports.criar = (a, usuarioId) =>
    banco.um(
        `INSERT INTO animais (nome, especie, sexo, idade_aproximada, data_entrada, observacoes, criado_por)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [a.nome, a.especie, a.sexo, a.idade_aproximada, a.data_entrada, a.observacoes, usuarioId]
    );

exports.atualizar = (id, a) =>
    banco.um(
        `UPDATE animais SET nome = $2, especie = $3, sexo = $4, idade_aproximada = $5,
                data_entrada = $6, observacoes = $7
          WHERE id = $1 RETURNING *`,
        [id, a.nome, a.especie, a.sexo, a.idade_aproximada, a.data_entrada, a.observacoes]
    );

exports.mudarSituacao = (id, situacao, dataSaida) =>
    banco.um("UPDATE animais SET situacao = $2, data_saida = $3 WHERE id = $1 RETURNING *", [id, situacao, dataSaida]);

exports.mudarFoto = (id, foto) => banco.um("UPDATE animais SET foto = $2 WHERE id = $1 RETURNING *", [id, foto]);

// RN19: só apaga se ainda estiver abrigado
exports.excluirAbrigado = (id) =>
    banco.um("DELETE FROM animais WHERE id = $1 AND situacao = 'abrigado' RETURNING *", [id]);

exports.adotadosNoPeriodo = (inicio, fim) =>
    banco.todos(
        `SELECT * FROM animais
          WHERE situacao = 'adotado'
            AND ($1::date IS NULL OR data_saida >= $1)
            AND ($2::date IS NULL OR data_saida <= $2)
          ORDER BY data_saida, nome`,
        [inicio, fim]
    );
