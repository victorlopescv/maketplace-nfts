# Kurio — marketplace de NFTs (frontend)

SPA de marketplace de NFTs: catálogo com busca, filtros e ordenação; detalhe com edições; carrinho com
cupom; pagamento com carteira; confirmação do pedido; perfil e carteiras; tempo real por Socket.IO.
Não há backend: uma **API simulada roda no navegador** (MSW para REST e WebSocket), com banco em
`localStorage`, cenários determinísticos e uma API de controle para reproduzir falhas.

- **Aplicação publicada:** https://maketplace-nfts.vercel.app/
- **Decisões e contratos:** [`ARCHITECTURE.md`](./ARCHITECTURE.md)
- **Resultados do Lighthouse:** [`lighthouse/RESULTADOS.md`](./lighthouse/RESULTADOS.md)

## Stack

React 19 · TypeScript 5.9 (estrito) · Vite 8 · TanStack Router e Query · Axios · Socket.IO · Tailwind 4 ·
shadcn/ui (Radix) · MSW 2 · zod 4 · react-hook-form · Playwright · Lighthouse.

## Setup

Requisitos: **Node ≥ 22.19** (veja `.nvmrc`) e **pnpm 10** (`corepack enable`).

```bash
pnpm install
pnpm dev        # http://localhost:5173, com os mocks ligados
```

> Abra sempre por `http://localhost:…` (ou HTTPS). O service worker do MSW e o `crypto.subtle`
> (hash PBKDF2 das senhas) só existem em contexto seguro; por um IP de rede (`http://192.168…`) o app
> avisa que os mocks não iniciaram.

### Variáveis de ambiente

Copie `.env.example` se quiser mudar algo. Todas são opcionais.

| Variável            | Padrão  | Função                                                                                    |
| ------------------- | ------- | ----------------------------------------------------------------------------------------- |
| `VITE_ENABLE_MOCKS` | `false` | Liga a API simulada. Também fica ligada nos modos `demo` (`pnpm dev`, `pnpm build:demo`). |
| `VITE_API_URL`      | `/api`  | Base da API REST (mesma origem).                                                          |
| `VITE_SOCKET_URL`   | vazio   | Origem do Socket.IO (vazio = mesma origem).                                               |

## Comandos

| Comando                          | O que faz                                                                                                 |
| -------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                       | Desenvolvimento com mocks (modo `demo`).                                                                  |
| `pnpm build` / `pnpm build:demo` | Build de produção / build com mocks ligados (o que o deploy publica).                                     |
| `pnpm preview`                   | Serve o build em `http://localhost:4173`, com os headers de segurança do `vercel.json`.                   |
| `pnpm typecheck`                 | `tsc -b` (strict, sem `any`).                                                                             |
| `pnpm lint` / `pnpm format`      | ESLint (type-checked, a11y, limites de camada) / Prettier.                                                |
| `pnpm test:e2e`                  | Playwright (Chromium, desktop 1440×900 e mobile 390×844). Sobe o build sozinho.                           |
| `pnpm test:visual`               | Regressão visual (início, detalhe, carrinho, pagamento). `pnpm test:visual:update` regenera as baselines. |
| `pnpm lighthouse`                | Lighthouse mobile e desktop (início e detalhe, 3 execuções), relatórios em `lighthouse/reports/`.         |

Primeira execução dos testes: `pnpm exec playwright install chromium`. Para o Lighthouse, defina
`CHROME_PATH` se o Chrome não estiver no caminho padrão. As baselines visuais foram geradas no contêiner
oficial do Playwright; em outro sistema, fontes e antialiasing podem gerar diferenças pequenas.

## Credenciais fictícias

| Usuário    | E-mail             | Senha        |
| ---------- | ------------------ | ------------ |
| Ana Souza  | `ana@kurio.test`   | `Kurio#2026` |
| Bruno Lima | `bruno@kurio.test` | `Kurio#2026` |

Cupons: `KURIO10` (10%, válido) e `EXPIRADO` (recusado). Dados 100% fictícios, só para a demonstração.
Você também pode criar uma conta em **Entrar → Criar conta**.

## Cenários da API simulada

Escolha pela URL: `/?scenario=<id>`. A escolha persiste no navegador e cada cenário tem o próprio banco.

| `id`                                     | Comportamento                                                                     |
| ---------------------------------------- | --------------------------------------------------------------------------------- |
| `default`                                | Sucesso, latência baixa, pagamento confirmado.                                    |
| `empty-catalog`                          | Nenhum NFT: estados vazios.                                                       |
| `slow`                                   | Latência de 1,5 a 3 s (semente fixa): skeletons.                                  |
| `offline`                                | Toda requisição falha por falta de conexão.                                       |
| `server-errors`                          | As 2 primeiras chamadas de catálogo e favoritos falham com 503.                   |
| `out-of-order`                           | A 1ª busca do catálogo responde depois da 2ª (a tela não pode regredir).          |
| `session-expired`                        | A sessão expira após 3 requisições autenticadas.                                  |
| `forbidden`                              | Carteiras respondem 403.                                                          |
| `register-conflict`                      | Todo cadastro responde "e-mail já em uso".                                        |
| `wallet-rejected`                        | A conexão da carteira é recusada.                                                 |
| `price-change-at-checkout`               | O preço de um item sobe ao criar o pedido.                                        |
| `sold-out-at-checkout`                   | Uma edição esgota ao criar o pedido.                                              |
| `order-timeout-then-recover`             | O pedido é criado e a resposta dá timeout; reenviar com a mesma chave o recupera. |
| `payment-confirmed` / `payment-rejected` | O pedido pendente é confirmado / recusado.                                        |

**Resetar:** abra o console do navegador e rode

```js
await fetch('/__mock/reset', { method: 'POST' })
location.reload()
```

(ou limpe os dados do site). `GET /__mock/state` mostra o cenário ativo e a lista.

## Reproduzir fluxos de falha e de tempo real

A API de controle `/__mock/*` é o **único** jeito de alterar o "servidor" (a interface nunca simula eventos).
Rode no console da página:

```js
const mock = (path, body, method = 'POST') =>
  fetch(`/__mock/${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  })

await mock('failures', { method: 'GET', match: '/api/nfts', status: 503, times: 3 }) // 3 falhas de catálogo
await mock('session/expire') // expira a sessão atual
await mock('nfts/emerald-ape-042', { price: '9.99' }, 'PATCH') // muda o preço (evento nft.updated)
await mock('orders/<id>/resolve') // resolve o pedido pendente agora (o desfecho vem do cenário)
await mock('realtime/drop') // perde um evento (a reconexão reconcilia)
await mock('realtime/duplicate-last') // reenvia o último evento (deve ser ignorado)
await mock('realtime/emit-stale') // emite versão antiga (deve ser ignorada)
```

Receitas:

1. **Preço mudou no checkout:** `?scenario=price-change-at-checkout` → adicione ao carrinho → Pagamento →
   conecte a carteira → Confirmar. O app exige revisar os novos valores antes de confirmar de novo.
2. **Compra sem resposta:** `?scenario=order-timeout-then-recover` → confirmar → a tela avisa que a
   compra pode ter sido criada; confirmar de novo não cobra duas vezes (mesma chave de idempotência).
3. **Estoque em tempo real:** abra um NFT, rode `mock('nfts/<id>', { available: { '<edição>': 0 } }, 'PATCH')` e a
   edição passa a indisponível na tela, sem recarregar.
4. **Pagamento:** `?scenario=payment-confirmed` ou `payment-rejected`; o pedido nasce pendente e o
   resultado chega por Socket.IO.

## Testes

Playwright em Chromium, desktop e mobile, contra o build de demonstração: catálogo e URL, detalhe,
autenticação e sessão, favoritos, carrinho, pagamento e falhas, perfil e carteiras, tempo real
(inclusive reconexão, duplicados e fora de ordem), teclado e foco, axe, skeletons e nova tentativa,
regressão visual. Os testes só interagem por papéis e rótulos acessíveis e só
disparam eventos pela API de controle; cada teste começa com o estado isolado.

```bash
pnpm test:e2e
```

## Estrutura

```
src/
  routes/       rotas (TanStack Router, por arquivo): só montam telas
  features/     catalog, nft, cart, auth, favorites, checkout, orders, profile, wallets, account
  shared/       api (Axios), realtime (Socket.IO), session, components, lib
  contracts/    schemas zod: fonte única dos tipos de transporte
  mocks/        API simulada (só main.tsx a importa)
e2e/            testes Playwright
lighthouse/     configuração e resultados da auditoria
```

Direção das dependências: `routes → features → shared/contracts`. O ESLint falha se alguém quebrar.
