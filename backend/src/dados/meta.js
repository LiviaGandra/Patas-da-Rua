const banco = require("./banco");

exports.listarCustos = () =>
    banco.todos(
        `SELECT c.id, c.valor, c.criado_em, u.nome AS usuario
           FROM custos_medios c LEFT JOIN usuarios u ON u.id = c.criado_por
          ORDER BY c.criado_em DESC, c.id DESC`
    );

exports.definirCusto = (valor, usuarioId) =>
    banco.um("INSERT INTO custos_medios (valor, criado_por) VALUES ($1, $2) RETURNING *", [valor, usuarioId]);

// RN01, RN02, RN08 e RN09 para o mês atual
exports.mesCorrente = () =>
    banco.um(
        `SELECT date_trunc('month', current_date)::date AS mes,
                (SELECT count(*)::int FROM animais WHERE situacao = 'abrigado') AS animais,
                COALESCE((SELECT valor FROM custos_medios ORDER BY criado_em DESC, id DESC LIMIT 1), 0) AS custo,
                (SELECT COALESCE(sum(valor), 0) FROM doacoes
                  WHERE cancelada_em IS NULL
                    AND data_recebimento >= date_trunc('month', current_date)
                    AND data_recebimento < date_trunc('month', current_date) + interval '1 month') AS arrecadado`
    );

// RN03 e RN04: grava a meta dos meses encerrados que ainda não foram fechados,
// usando os animais abrigados no fim do mês e o custo que valia na época
exports.fecharMesesEncerrados = () =>
    banco.query(
        `INSERT INTO fechamentos_mensais (mes, animais_abrigados, custo_medio, meta)
         SELECT g.mes::date, a.qtd, c.valor, a.qtd * c.valor
           FROM generate_series(
                    (SELECT date_trunc('month', min(criado_em))::timestamp FROM custos_medios),
                    date_trunc('month', current_date)::timestamp - interval '1 month',
                    interval '1 month') AS g(mes)
          CROSS JOIN LATERAL (
                SELECT count(*)::int AS qtd FROM animais
                 WHERE data_entrada < g.mes + interval '1 month'
                   AND (data_saida IS NULL OR data_saida >= g.mes + interval '1 month')) a
          CROSS JOIN LATERAL (
                SELECT valor FROM custos_medios
                 WHERE criado_em < g.mes + interval '1 month'
                 ORDER BY criado_em DESC, id DESC LIMIT 1) c
             ON CONFLICT (mes) DO NOTHING`
    );

// RF18: meta congelada e arrecadado pela data de recebimento (RN08)
exports.historico = () =>
    banco.todos(
        `WITH arrecadacao AS (
             SELECT date_trunc('month', data_recebimento)::date AS mes, sum(valor) AS total
               FROM doacoes WHERE cancelada_em IS NULL GROUP BY 1)
         SELECT mes,
                COALESCE(f.animais_abrigados, 0) AS animais,
                COALESCE(f.custo_medio, 0) AS custo,
                COALESCE(r.total, 0) AS arrecadado,
                COALESCE(f.meta, 0) AS meta
           FROM fechamentos_mensais f FULL JOIN arrecadacao r USING (mes)
          WHERE mes < date_trunc('month', current_date)
          ORDER BY mes DESC`
    );
