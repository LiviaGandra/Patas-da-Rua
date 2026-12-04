// npm run db:seed: dados fictícios para testes e apresentação
// só funciona com o banco vazio, para não misturar com dados reais
const banco = require("../src/dados/banco");

const NOMES = [
    ["Thor", "cao", "macho", "2 anos"], ["Luna", "gato", "femea", "1 ano"], ["Mel", "cao", "femea", "4 anos"],
    ["Simba", "gato", "macho", "3 anos"], ["Bob", "cao", "macho", "6 anos"], ["Nina", "gato", "femea", "8 meses"],
    ["Pingo", "cao", "macho", "1 ano"], ["Amora", "cao", "femea", "5 anos"],
];

async function principal() {
    const cliente = await banco.connect();
    try {
        await cliente.query("BEGIN");
        const { rows } = await cliente.query(
            `SELECT (SELECT count(*) FROM animais) + (SELECT count(*) FROM doacoes)
                  + (SELECT count(*) FROM custos_medios) AS total`);
        if (Number(rows[0].total) > 0) throw new Error("o banco já tem dados; nada foi alterado.");

        for (const [nome, especie, sexo, idade] of NOMES) {
            await cliente.query(
                `INSERT INTO animais (nome, especie, sexo, idade_aproximada, data_entrada, foto)
                 VALUES ($1, $2, $3, $4, (current_date - interval '5 months')::date, $5)`,
                [nome, especie, sexo, idade, nome === "Thor" ? "/imagens/Cachorro 1.jpeg" : null]);
        }
        await cliente.query(
            `INSERT INTO animais (nome, especie, sexo, data_entrada, situacao, data_saida)
             VALUES ('Frida', 'gato', 'femea', (current_date - interval '5 months')::date, 'adotado',
                     (current_date - interval '1 month')::date)`);

        await cliente.query(
            `INSERT INTO custos_medios (valor, criado_em)
             VALUES (280, now() - interval '3 months'), (300, now() - interval '1 month')`);

        // doações dos últimos 3 meses e do mês atual
        for (const [mesesAtras, valores] of [[3, [900, 750, 500]], [2, [1200, 800, 700]], [1, [1000, 850, 400]], [0, [600, 350, 250]]]) {
            for (const [i, valor] of valores.entries()) {
                await cliente.query(
                    `INSERT INTO doacoes (valor, data_recebimento, forma, doador_nome)
                     VALUES ($1, (date_trunc('month', current_date) - make_interval(months => $2))::date, $3, $4)`,
                    [valor, mesesAtras, i % 2 ? "transferencia" : "pix", i === 2 ? null : `Doador Exemplo ${i + 1}`]);
            }
        }
        await cliente.query(
            "INSERT INTO doacoes_materiais (item, quantidade, data_recebimento) VALUES ('Ração para cães (kg)', 15, current_date)");
        await cliente.query("COMMIT");
        console.log("Dados fictícios inseridos.");
    } catch (erro) {
        await cliente.query("ROLLBACK");
        throw erro;
    } finally {
        cliente.release();
    }
}

principal()
    .catch((erro) => {
        console.error("Falha:", erro.message);
        process.exitCode = 1;
    })
    .finally(() => banco.end());
