# Patas da Rua

Sistema web da ONG Patas da Rua: animais abrigados, meta mensal, doações e transparência.

**Tecnologias:** HTML, CSS e JavaScript · Node.js com Express · PostgreSQL

## Como rodar

Precisa de Node.js 20.12 ou mais novo e de PostgreSQL. Dentro da pasta `backend`:

1. `npm install`
2. Copie `.env.example` para `.env` e preencha `PGPASSWORD` e `SESSION_SECRET`.
3. `npm run db:setup` cria o banco e as tabelas.
4. `npm run criar-admin` cadastra o primeiro administrador.
5. Opcional: `npm run db:seed` insere dados fictícios (só com o banco vazio).
6. `npm start` e abra http://localhost:3000

Abra sempre por esse endereço. Com Live Server ou clicando no HTML, as páginas não alcançam a API.

## Perfis

| Perfil | Como a conta é criada | O que acessa |
|---|---|---|
| Administrador | `npm run criar-admin` ou tela Usuários | Tudo |
| Voluntário | Tela Usuários (pelo administrador) | Animais, doações, painel e relatórios |
| Doador | Ele mesmo, em `cadastro.html` (opcional) | Só a página Minha conta, com as próprias doações |

Ao registrar uma doação, a equipe pode ligá-la à conta do doador. Doações sem conta continuam permitidas.

## Pix simulado

O botão "Quero doar" abre `doar.html`, onde qualquer pessoa informa o valor e envia um Pix de demonstração
(nenhum valor é cobrado). O Pix fica pendente na tela Doações do painel até um voluntário ou administrador
aprovar ou recusar. Só depois de aprovado ele vira uma doação e entra na meta, com a data do envio.

## Organização

| Pasta | Camada |
|---|---|
| `*.html`, `css/`, `js/`, `imagens/` | Interface pública |
| `painel/` | Interface interna (exige login) |
| `backend/src/rotas/` | Rotas da API e controle de acesso |
| `backend/src/regras/` | Regras de negócio e validação |
| `backend/src/dados/` | Consultas SQL parametrizadas |
| `backend/db/schema.sql` | Modelo do banco |

## Backup

`npm run db:backup` salva o banco em `backend/backups` e mantém os 14 arquivos mais recentes.
Para rodar todo dia, crie uma tarefa no Agendador de Tarefas do Windows que execute
`node scripts/backup.js` com início na pasta `backend`. As fotos ficam em `backend/uploads`.

Para restaurar: `pg_restore --clean --if-exists -d patas_da_rua arquivo.dump`

## Produção

Use `NODE_ENV=production` atrás de um proxy com HTTPS que envie `X-Forwarded-Proto`.
Nesse modo, acessos HTTP são redirecionados e o cookie de sessão só trafega por HTTPS.
