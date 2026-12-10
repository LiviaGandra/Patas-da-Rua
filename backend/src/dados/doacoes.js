const banco = require("./banco");

const SELECAO = `
    SELECT d.*, c.nome AS cancelada_por_nome, u.nome AS doador_conta
      FROM doacoes d
      LEFT JOIN usuarios c ON c.id = d.cancelada_por
      LEFT JOIN usuarios u ON u.id = d.doador_id`;

exports.listar = ({ inicio, fim, forma }) =>
    banco.todos(
        `${SELECAO}
          WHERE ($1::date IS NULL OR d.data_recebimento >= $1)
            AND ($2::date IS NULL OR d.data_recebimento <= $2)
            AND ($3::text IS NULL OR d.forma = $3)
          ORDER BY d.data_recebimento DESC, d.id DESC`,
        [inicio, fim, forma]
    );

exports.buscar = (id) => banco.um(`${SELECAO} WHERE d.id = $1`, [id]);

exports.criar = (d, usuarioId) =>
    banco.um(
        `INSERT INTO doacoes (valor, data_recebimento, forma, doador_nome, doador_id, observacao, criado_por)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [d.valor, d.data_recebimento, d.forma, d.doador_nome, d.doador_id, d.observacao, usuarioId]
    );

exports.atualizar = (id, d) =>
    banco.um(
        `UPDATE doacoes SET valor = $2, data_recebimento = $3, forma = $4, doador_nome = $5, doador_id = $6,
                observacao = $7
          WHERE id = $1 AND cancelada_em IS NULL RETURNING *`,
        [id, d.valor, d.data_recebimento, d.forma, d.doador_nome, d.doador_id, d.observacao]
    );

exports.cancelar = (id, justificativa, usuarioId) =>
    banco.um(
        `UPDATE doacoes SET cancelada_em = now(), justificativa = $2, cancelada_por = $3
          WHERE id = $1 AND cancelada_em IS NULL RETURNING *`,
        [id, justificativa, usuarioId]
    );

// RN09: relatório do mês, sem as canceladas
exports.validasDoMes = (mes) =>
    banco.todos(
        `SELECT d.*, COALESCE(d.doador_nome, u.nome) AS doador_nome
           FROM doacoes d LEFT JOIN usuarios u ON u.id = d.doador_id
          WHERE d.cancelada_em IS NULL
            AND d.data_recebimento >= $1::date
            AND d.data_recebimento < $1::date + interval '1 month'
          ORDER BY d.data_recebimento, d.id`,
        [mes]
    );

// doações ligadas à conta do doador, sem dados internos
exports.doDoador = (doadorId) =>
    banco.todos(
        `SELECT data_recebimento, valor, forma, cancelada_em IS NOT NULL AS cancelada
           FROM doacoes WHERE doador_id = $1
          ORDER BY data_recebimento DESC, id DESC`,
        [doadorId]
    );

exports.listarMateriais = () =>
    banco.todos("SELECT * FROM doacoes_materiais ORDER BY data_recebimento DESC, id DESC");

exports.criarMaterial = (m, usuarioId) =>
    banco.um(
        `INSERT INTO doacoes_materiais (item, quantidade, data_recebimento, criado_por)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [m.item, m.quantidade, m.data_recebimento, usuarioId]
    );
