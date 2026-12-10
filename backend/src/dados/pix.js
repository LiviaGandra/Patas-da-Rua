const banco = require("./banco");

exports.criar = (p) =>
    banco.um(
        `INSERT INTO pix_simulados (valor, doador_nome, doador_id) VALUES ($1, $2, $3)
         RETURNING id, valor, data_envio, situacao`,
        [p.valor, p.doador_nome, p.doador_id]
    );

exports.pendentes = () =>
    banco.todos(
        `SELECT p.id, p.valor, p.data_envio, p.criado_em, COALESCE(p.doador_nome, u.nome) AS doador_nome
           FROM pix_simulados p LEFT JOIN usuarios u ON u.id = p.doador_id
          WHERE p.situacao = 'pendente'
          ORDER BY p.criado_em, p.id`
    );

// aprova e cria a doação na mesma transação, para não aprovar duas vezes
exports.aprovar = async (id, usuarioId) => {
    const cliente = await banco.connect();
    try {
        await cliente.query("BEGIN");
        const pix = (await cliente.query(
            `UPDATE pix_simulados SET situacao = 'aprovado', analisado_por = $2, analisado_em = now()
              WHERE id = $1 AND situacao = 'pendente' RETURNING *`,
            [id, usuarioId]
        )).rows[0];
        if (!pix) {
            await cliente.query("ROLLBACK");
            return null;
        }
        // RN08: a doação conta no dia em que o Pix foi enviado
        const doacao = (await cliente.query(
            `INSERT INTO doacoes (valor, data_recebimento, forma, doador_nome, doador_id, observacao, criado_por)
             VALUES ($1, $2, 'pix', $3, $4, $5, $6) RETURNING *`,
            [pix.valor, pix.data_envio, pix.doador_nome, pix.doador_id, `Pix simulado nº ${pix.id}`, usuarioId]
        )).rows[0];
        await cliente.query("UPDATE pix_simulados SET doacao_id = $2 WHERE id = $1", [id, doacao.id]);
        await cliente.query("COMMIT");
        return doacao;
    } catch (erro) {
        await cliente.query("ROLLBACK");
        throw erro;
    } finally {
        cliente.release();
    }
};

exports.recusar = (id, motivo, usuarioId) =>
    banco.um(
        `UPDATE pix_simulados SET situacao = 'recusado', motivo = $2, analisado_por = $3, analisado_em = now()
          WHERE id = $1 AND situacao = 'pendente' RETURNING *`,
        [id, motivo, usuarioId]
    );

// Pix do doador que ainda não viraram doação (pendentes ou recusados)
exports.doDoador = (doadorId) =>
    banco.todos(
        `SELECT data_envio, valor, situacao FROM pix_simulados
          WHERE doador_id = $1 AND situacao <> 'aprovado'
          ORDER BY data_envio DESC, id DESC`,
        [doadorId]
    );
