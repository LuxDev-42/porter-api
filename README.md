# Porter API

API REST + Socket.IO que dá suporte ao **Porter**, uma plataforma de micro-entregas locais (trabalho final das disciplinas DAM e DAW). Este serviço atende tanto o frontend web (`porter-vue`) quanto o app mobile (`porter-prototype`, React Native/Expo), fornecendo autenticação, cadastro de entregas, rotas de entregadores, histórico e avaliações — com atualizações em tempo real via WebSocket.

> POC/projeto acadêmico: persistência em arquivo JSON, sem senha real e com dados de demonstração (seed) sempre garantidos.

## Sumário

- [Propósito](#propósito)
- [Stack](#stack)
- [Arquitetura e conceitos do domínio](#arquitetura-e-conceitos-do-domínio)
- [Autenticação](#autenticação)
- [Endpoints](#endpoints)
- [Eventos em tempo real (Socket.IO)](#eventos-em-tempo-real-socketio)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Rodando localmente](#rodando-localmente)
- [Build e execução com Docker](#build-e-execução-com-docker)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Persistência de dados](#persistência-de-dados)

## Propósito

O Porter conecta duas pontas:

- **Solicitante** — cria uma entrega (origem, destino, item, tipo/peso/dimensão), recebe uma estimativa de preço e acompanha o status até a conclusão.
- **Porter (entregador)** — vê entregas abertas de outras pessoas, aceita uma delas e a conclui.

A mesma pessoa pode alternar entre os dois papéis (não são contas separadas); a API expõe o estado de cada entrega (`open` → `active` → `done`) e notifica os clientes em tempo real conforme ele muda.

## Stack

- **Node.js** + **Express 4** — servidor HTTP e rotas REST
- **express-session** — sessão via cookie (cliente web)
- **Socket.IO 4** — eventos em tempo real (nova entrega, aceite, conclusão, avaliação)
- **cors** — liberado por origin refletida (`origin: true`), com `credentials: true`
- Persistência em **arquivo JSON** (`data/db.json`) via `fs` síncrono — sem banco de dados externo
- Sem TypeScript, sem ORM, sem testes automatizados (fora do escopo da POC)

## Arquitetura e conceitos do domínio

- **Banco único** em memória/arquivo: `{ users, deliveries, routes, history, reviews }` (ver `src/db.js` e `src/seed.js`).
- **Seed garantido a cada leitura**: os usuários de demonstração (Luiz Victor `id:1` e Raissa Silvano `id:2`, entregadora de demo) são restaurados automaticamente se ausentes do `db.json` (`ensureSeed`), assim como rotas, histórico e avaliações associados a eles.
- **Ciclo de vida de uma entrega** (campo `status`):
  1. `open` — criada pelo solicitante, visível para outros usuários como "entrega aberta".
  2. `active` — um Porter aceitou (`accepterId` preenchido). Não é possível aceitar a própria entrega.
  3. `done` — o Porter concluiu. Só neste momento são geradas entradas de **histórico** (uma para quem pediu — `pedida` — e outra para quem entregou — `feita`), habilitando a avaliação mútua.
- **Cálculo de preço** (`src/calcPrice.js`): combina um valor de distância simulado, fator por tipo de item, peso, comprimento e "demanda da região" (aleatória, simulando picos de demanda). Usado tanto na prévia (`POST /deliveries/price`) quanto na criação real da entrega.
- **Avaliações bidirecionais**: ao concluir, cada parte pode avaliar a outra uma única vez por entrega; a nota média do usuário avaliado é recalculada automaticamente.

## Autenticação

Não há senha nesta POC — é um mecanismo simplificado para fins de demonstração:

- `POST /auth/login` aceita **qualquer** `username`; se o nome não existir, cria um usuário novo na hora. Login com "Luiz Victor" sempre entra no perfil semeado (`id:1`).
- A sessão é resolvida por **duas fontes**, para suportar os dois clientes do projeto:
  - **Cookie de sessão** (`express-session`) — usado pelo frontend Vue.
  - **Header `X-User-Id`** — usado pelo app React Native/Expo, cujo `fetch` não mantém cookies de forma confiável.
- `src/middleware/requireAuth.js` resolve o usuário (`resolveUserId`) a partir de qualquer uma das duas fontes e injeta `req.userId`; todas as rotas protegidas dependem desse middleware.

## Endpoints

Prefixo base: raiz do serviço (ex.: `http://localhost:3001`).

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/` | não | Metadados da API e lista de endpoints |
| GET | `/health` | não | Healthcheck (`{ ok: true, ts }`) |
| POST | `/auth/login` | não | Login por `username` (cria usuário se não existir) |
| POST | `/auth/logout` | não | Encerra a sessão |
| GET | `/auth/me` | sim | Retorna o usuário autenticado |
| GET | `/deliveries` | sim | Entregas abertas de **outros** usuários (lista do Porter); marca `onRoute` quando bate com uma rota ativa do usuário |
| GET | `/deliveries/mine` | sim | Entregas solicitadas pelo usuário logado, ainda não concluídas (lista do Solicitante) |
| GET | `/deliveries/active` | sim | Entregas ativas envolvendo o usuário, com `role: 'accepter' \| 'requester'` |
| POST | `/deliveries/price` | sim | Prévia de preço sem criar a entrega (`{ type, weightKg, lengthCm }`) |
| POST | `/deliveries` | sim | Cria uma entrega (`status: open`); emite `new-delivery` |
| PATCH | `/deliveries/:id/accept` | sim | Porter aceita a entrega (`status: active`); 403 se for a própria; 409 se não estiver mais `open`; emite `delivery-taken` |
| PATCH | `/deliveries/:id/complete` | sim | Conclui a entrega (`status: done`), gera histórico para as duas partes; emite `delivery-completed` |
| GET | `/routes` | sim | Rotas cadastradas pelo usuário logado |
| POST | `/routes` | sim | Cadastra uma rota rotineira (`{ from, to, time, days[] }`) |
| DELETE | `/routes/:id` | sim | Remove uma rota do próprio usuário |
| GET | `/history` | sim | Histórico de entregas (`pedida`/`feita`) do usuário |
| GET | `/reviews` | sim | Avaliações **recebidas** pelo usuário logado |
| POST | `/reviews` | sim | Avalia a contraparte de uma entrega concluída (`{ deliveryId, stars, text }`); 409 se já avaliada; emite `new-review` |

Autenticação (`sim`) exige cookie de sessão válido ou header `X-User-Id`.

## Eventos em tempo real (Socket.IO)

Emitidos pelo servidor, sem salas — os clientes filtram pelo próprio `userId`:

- `new-delivery` — nova entrega criada (payload inclui `requesterId`)
- `delivery-taken` — entrega aceita por um Porter (`id`, `requesterId`, `accepterId`)
- `delivery-completed` — entrega concluída (`id`, `requesterId`, `accepterId`)
- `new-review` — nova avaliação recebida (`userId` do destinatário)

## Estrutura de pastas

```
porter-api/
├── src/
│   ├── index.js              # bootstrap: Express, sessão, CORS, Socket.IO, rotas
│   ├── db.js                 # leitura/escrita do db.json + garantia de seed
│   ├── seed.js                # dados de demonstração e ensureSeed()
│   ├── calcPrice.js           # regra de cálculo de preço
│   ├── middleware/
│   │   └── requireAuth.js     # resolve sessão/cookie ou header X-User-Id
│   └── routes/
│       ├── auth.js
│       ├── deliveries.js
│       ├── userRoutes.js      # rotas rotineiras dos entregadores (endpoint /routes)
│       ├── history.js
│       └── reviews.js
├── data/
│   └── db.json                # "banco" em arquivo (gitignored, recriado do seed)
├── .config/docker/node/       # Dockerfile.local + script de start
├── docker-compose.local.yml
├── Makefile
└── .env
```

## Rodando localmente

Pré-requisitos: Node.js compatível com as dependências (Express 4, Socket.IO 4).

```bash
cd porter-api
npm install
npm start        # node --watch src/index.js — porta 3001 (ou $PORT)
```

Para rodar sem o watcher de arquivos:

```bash
npm run prod      # node src/index.js
```

A API sobe em `http://0.0.0.0:3001` e cria `data/db.json` automaticamente no primeiro start, populado com os dados de seed.

## Build e execução com Docker

O projeto usa `make` sobre `docker compose`, selecionando o compose file pelo `APP_ENV` definido em `.env` (`docker-compose.${APP_ENV}.yml` → hoje `docker-compose.local.yml`).

```bash
cd porter-api
make build        # build sem cache
# ou
make build-cache  # build com cache

make up           # sobe em background — container "porter-api", porta 3001
make watch        # sobe em foreground (logs no terminal)
make down         # derruba os containers
make restart       # down + up
make logs-api      # segue os logs do container porter-api
make reset-db      # remove data/db.json (recriado com o seed no próximo start)
```

O `docker-compose.local.yml` builda a partir de `.config/docker/node/Dockerfile.local` (Node LTS Alpine), monta o diretório do projeto como volume (`./:/app/`) e expõe a porta `${APP_PORT:-3001}`.

**Gotcha de hot-reload**: mesmo com `node --watch`, edições em `src/**` feitas fora do container **não são detectadas** via bind mount (inotify não propaga nesse setup). Após editar o código, rode:

```bash
docker restart porter-api
```

## Variáveis de ambiente

Definidas em `.env` (não versionado, mas presente localmente):

| Variável | Descrição | Valor de demo |
|---|---|---|
| `APP_ENV` | Seleciona o compose file (`docker-compose.${APP_ENV}.yml`) | `local` |
| `APP_PORT` | Porta exposta pelo container | `3001` |
| `SESSION_SECRET` | Segredo do `express-session` | `porter-secret-2026` |

## Persistência de dados

Não há banco de dados externo: tudo é lido/escrito em `data/db.json` via `fs.readFileSync`/`writeFileSync` (síncrono, sem lock — adequado para uma POC de usuário único/baixa concorrência, não para produção). O arquivo é gitignored e recriado automaticamente a partir do seed (`src/seed.js`) sempre que estiver ausente ou corrompido. Os perfis de demonstração (Luiz Victor e Raissa Silvano) e seus dados associados (rotas, histórico, avaliações) são reconferidos a cada leitura e restaurados se removidos.
