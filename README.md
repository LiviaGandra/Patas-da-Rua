# Patas da Rua 🐾

Site para uma ONG que resgata e cuida de animais de rua. O visitante vê os animais disponíveis para adoção,
acompanha quanto a ONG já arrecadou no mês e pode fazer uma doação. A equipe usa um painel para cadastrar
os animais, registrar as doações e tirar relatórios.

Trabalho da disciplina Sistemas Web 1, feito em dupla:
Livia Gandra: Front-end & Thiago Ker: Back-end e o banco de dados.

## O que tem no sistema

- Página de animais com foto, mostrando só os que ainda estão no abrigo.
- Meta do mês calculada pelo número de animais abrigados vezes o custo médio de cada um.
- Página de transparência com a meta, o valor arrecadado e o histórico dos meses anteriores.
- Doação por Pix de demonstração, sem cobrança real. O Pix só entra na meta depois que a equipe aprova.
- Conta opcional para o doador acompanhar as próprias doações.
- Painel da equipe com animais, doações em dinheiro e em materiais, custo médio, usuários e relatórios em CSV.

**Tecnologias:** HTML, CSS e JavaScript no front-end; Node.js com Express e PostgreSQL no back-end.

## Documentos do trabalho

Ficam na pasta `Outros`: identificação do problema, levantamento de requisitos, pitch, link do vídeo e,
em `artefatosDePlanejamento`, as personas, histórias de usuário, diagramas, wireframes e o protótipo de
baixa fidelidade.

## Como rodar

Você vai precisar do Node.js 20.12 ou mais novo e do PostgreSQL (usamos a versão 18).
Os comandos são rodados dentro da pasta `backend`:

1. `npm install`
2. Copie o arquivo `.env.example` com o nome `.env` e preencha `PGPASSWORD` (senha do seu PostgreSQL)
   e `SESSION_SECRET` (o próprio arquivo mostra como gerar).
3. `npm run db:setup` para criar o banco e as tabelas.
4. `npm run criar-admin` para cadastrar o primeiro administrador.
5. `npm run db:seed` se quiser dados de exemplo (só funciona com o banco vazio).
6. `npm start` e abra http://localhost:3000

O site precisa ser aberto por esse endereço. Pelo Live Server ou abrindo o HTML direto, as páginas não
conseguem falar com a API.

## Perfis de acesso

| Perfil | Quem cria a conta | O que acessa |
|---|---|---|
| Administrador | `npm run criar-admin` ou outro administrador | Tudo |
| Voluntário | O administrador, na tela Usuários | Animais, doações, painel e relatórios |
| Doador | A própria pessoa, em `cadastro.html` | A página Minha conta, com as doações dela |

A conta de doador não é obrigatória. Dá para doar sem cadastro, e a equipe pode ligar uma doação à conta
do doador quando ele tiver uma.

## Organização das pastas

| Pasta | O que tem |
|---|---|
| `*.html`, `css/`, `js/`, `imagens/` | Páginas públicas |
| `painel/` | Painel da equipe (exige login) |
| `backend/src/rotas/` | Rotas da API e controle de acesso |
| `backend/src/regras/` | Regras de negócio e validações |
| `backend/src/dados/` | Consultas SQL |
| `backend/db/schema.sql` | Tabelas do banco |

## Backup

`npm run db:backup` salva o banco em `backend/backups` e guarda os 14 arquivos mais recentes. Para fazer
isso todo dia, basta criar uma tarefa no Agendador de Tarefas do Windows rodando `node scripts/backup.js`
na pasta `backend`. As fotos dos animais ficam em `backend/uploads` e precisam ser copiadas à parte.

Para restaurar: `pg_restore --clean --if-exists -d patas_da_rua arquivo.dump`

