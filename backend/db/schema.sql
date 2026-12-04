-- Banco de dados do sistema Patas da Rua (PostgreSQL)

CREATE TABLE IF NOT EXISTS usuarios (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome        VARCHAR(120) NOT NULL,
    email       VARCHAR(160) NOT NULL,
    senha_hash  VARCHAR(100) NOT NULL,
    perfil      VARCHAR(20)  NOT NULL,
    ativo       BOOLEAN      NOT NULL DEFAULT TRUE,
    criado_em   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS usuarios_email_unico ON usuarios (lower(email));

-- doador: conta criada pelo próprio doador, só vê as suas doações
ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS usuarios_perfil_check;
ALTER TABLE usuarios ADD CONSTRAINT usuarios_perfil_check
    CHECK (perfil IN ('administrador', 'voluntario', 'doador'));

CREATE TABLE IF NOT EXISTS animais (
    id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome              VARCHAR(80)  NOT NULL,
    especie           VARCHAR(10)  NOT NULL CHECK (especie IN ('cao', 'gato')),
    sexo              VARCHAR(10)  CHECK (sexo IN ('macho', 'femea')),
    idade_aproximada  VARCHAR(40),
    data_entrada      DATE         NOT NULL,
    observacoes       TEXT,
    situacao          VARCHAR(10)  NOT NULL DEFAULT 'abrigado'
                      CHECK (situacao IN ('abrigado', 'adotado', 'outro')),
    data_saida        DATE,
    foto              VARCHAR(200),
    criado_por        INTEGER REFERENCES usuarios (id),
    criado_em         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    -- RN18: quem saiu do abrigo precisa ter data de saída
    CHECK ((situacao = 'abrigado') = (data_saida IS NULL)),
    CHECK (data_saida >= data_entrada)
);

-- RF09: cada alteração do custo médio vira uma linha nova (histórico)
CREATE TABLE IF NOT EXISTS custos_medios (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    valor       NUMERIC(10, 2) NOT NULL CHECK (valor > 0),
    criado_por  INTEGER REFERENCES usuarios (id),
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RN03: meta congelada no fim de cada mês
CREATE TABLE IF NOT EXISTS fechamentos_mensais (
    mes                DATE PRIMARY KEY CHECK (EXTRACT(DAY FROM mes) = 1),
    animais_abrigados  INTEGER        NOT NULL,
    custo_medio        NUMERIC(10, 2) NOT NULL,
    meta               NUMERIC(14, 2) NOT NULL,
    fechado_em         TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS doacoes (
    id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    valor             NUMERIC(12, 2) NOT NULL CHECK (valor > 0),
    data_recebimento  DATE           NOT NULL,
    forma             VARCHAR(15)    NOT NULL CHECK (forma IN ('pix', 'transferencia')),
    doador_nome       VARCHAR(120),
    observacao        TEXT,
    criado_por        INTEGER REFERENCES usuarios (id),
    criado_em         TIMESTAMPTZ    NOT NULL DEFAULT now(),
    -- RN10: a doação é cancelada com justificativa e responsável, nunca apagada
    cancelada_em      TIMESTAMPTZ,
    cancelada_por     INTEGER REFERENCES usuarios (id),
    justificativa     TEXT,
    CHECK (cancelada_em IS NULL OR (cancelada_por IS NOT NULL AND justificativa IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS doacoes_data ON doacoes (data_recebimento);

-- doação ligada à conta do doador (opcional)
ALTER TABLE doacoes ADD COLUMN IF NOT EXISTS doador_id INTEGER REFERENCES usuarios (id);
CREATE INDEX IF NOT EXISTS doacoes_doador ON doacoes (doador_id);

-- Pix simulado: o visitante informa o valor e a equipe aprova ou recusa.
-- Só depois de aprovado vira uma doação e entra na meta.
CREATE TABLE IF NOT EXISTS pix_simulados (
    id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    valor          NUMERIC(12, 2) NOT NULL CHECK (valor > 0),
    data_envio     DATE           NOT NULL DEFAULT current_date,
    doador_nome    VARCHAR(120),
    doador_id      INTEGER REFERENCES usuarios (id),
    situacao       VARCHAR(10)    NOT NULL DEFAULT 'pendente'
                   CHECK (situacao IN ('pendente', 'aprovado', 'recusado')),
    analisado_por  INTEGER REFERENCES usuarios (id),
    analisado_em   TIMESTAMPTZ,
    motivo         TEXT,
    doacao_id      INTEGER REFERENCES doacoes (id),
    criado_em      TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CHECK (situacao <> 'recusado' OR motivo IS NOT NULL)
);

-- RF15/RN11: só para controle, não entra no cálculo da meta
CREATE TABLE IF NOT EXISTS doacoes_materiais (
    id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    item              VARCHAR(120)   NOT NULL,
    quantidade        NUMERIC(10, 2) NOT NULL CHECK (quantidade > 0),
    data_recebimento  DATE           NOT NULL,
    criado_por        INTEGER REFERENCES usuarios (id),
    criado_em         TIMESTAMPTZ    NOT NULL DEFAULT now()
);

-- Sessões de login (formato exigido pelo connect-pg-simple)
CREATE TABLE IF NOT EXISTS sessoes (
    sid     VARCHAR      PRIMARY KEY,
    sess    JSON         NOT NULL,
    expire  TIMESTAMP(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS sessoes_expire ON sessoes (expire);
