# Arquitetura

Como o frontend do Kurio é organizado, por que, e o que ficou de fora. Setup e comandos estão no
[`README.md`](./README.md).

## 1. Visão geral

SPA em React 19 + Vite. **Não existe backend:** a API é simulada no navegador por MSW (REST e
WebSocket), com banco em `localStorage`. O cliente conversa com ela como se fosse um servidor real: só
por HTTP e Socket.IO, nunca por atalhos no cache.

```
routes ──► features ──► shared ──► contracts (zod)
                         ▲
main.tsx ──► mocks ──────┘   (só main.tsx importa src/mocks; o mock só importa contracts e shared/lib/eth)
```

- **routes:** TanStack Router por arquivo. Só montam telas, validam search params (zod) e guardam rotas
  privadas (`beforeLoad`).
- **features:** uma pasta por assunto (catalog, nft, cart, auth, favorites, checkout, orders, profile,
  wallets, account), com `api.ts` (queries e mutations), hooks e componentes. Uma feature só importa
  outra pelo `index.ts`.
- **shared:** cliente HTTP único, Socket.IO, sessão, componentes e utilitários.
- **components/ui (shadcn/ui):** componentes gerados pelo CLI e adaptados aos tokens do projeto
  (em português, sem `sm:`/`md:`): `button` e `input` (botões e campos), `dialog` (modal de login e
  cadastro), `sheet` (drawer de filtros), `dropdown-menu` (menu da conta), `slider` (faixa de preço),
  `skeleton` (carregamento, com o shimmer do projeto), `label` (rótulos dos formulários), `badge` (selo
  do carrinho) e `sonner` (avisos).
- **contracts:** schemas zod, **fonte única** dos tipos de transporte. Toda resposta, evento, search
  param e corpo é validado na borda; nada de `any` nem `as` para calar erro (o ESLint falha).

As regras de direção das camadas são impostas pelo ESLint, não por convenção.

## 2. Contratos REST

Erros usam `application/problem+json` com `code` estável (a interface decide pelo `code`, nunca pelo
texto). Valores em ETH trafegam como **string** e as contas são feitas em BigInt de wei
(`shared/lib/eth.ts`): nunca `number`.

| Método e rota                                                                                                                      | Uso                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `GET /api/nfts`                                                                                                                    | Catálogo: `q`, `view`, `sort`, `priceMin`, `priceMax`, `featured`, `page`, `pageSize` |
| `GET /api/nfts/:id`                                                                                                                | Detalhe, edições e estoque                                                            |
| `POST /api/auth/register` · `login` · `logout` · `GET /api/auth/session`                                                           | Conta e sessão                                                                        |
| `GET /api/me/favorites` · `PUT` e `DELETE /api/me/favorites/:nftId`                                                                | Favoritos (privados; idempotentes)                                                    |
| `GET /api/cart` · `POST /cart/items` · `PATCH` e `DELETE /cart/items/:itemId` · `PUT` e `DELETE /cart/coupon` · `POST /cart/merge` | Carrinho                                                                              |
| `POST /api/quotes`                                                                                                                 | Cotação: preços atuais, cupom, taxa de rede e total                                   |
| `POST /api/orders` (`Idempotency-Key`) · `GET /api/orders/:id`                                                                     | Pedido                                                                                |
| `GET` e `PATCH /api/me/profile` · `PUT /me/avatar` · `POST /me/password`                                                           | Perfil                                                                                |
| `GET/POST /api/me/wallets` · `PATCH /me/wallets/:id` · `POST /me/wallets/:id/connect` · `disconnect`                               | Carteiras                                                                             |

Pipeline de todo handler: **autenticação → posse do recurso → corpo validado com `zod.strictObject` →
regra no service → problem+json**. O **preço nunca vem do cliente**: o servidor recalcula tudo na cotação e
na criação do pedido. Recurso de outro usuário responde 404 (não 403), para não revelar que existe.

## 3. Eventos em tempo real (Socket.IO)

Conexão única por sessão, só depois de os mocks estarem prontos, `transports: ['websocket']`,
autenticada por `auth: { token }`.

| Evento          | Dados                                  | Efeito no cliente                            |
| --------------- | -------------------------------------- | -------------------------------------------- |
| `nft.updated`   | `price`, `editions[{ id, available }]` | Atualiza detalhe e catálogo no cache         |
| `order.updated` | `status`, `txHash`, `rejectionReason`  | Atualiza o pedido; a tela de resultado reage |

Todo evento traz `eventId`, `resource {type, id}`, `version`, `occurredAt` e, nos privados, `userId`.

## 4. Sessão

- Token **opaco**, de 2 h, devolvido no login e no cadastro. Senhas guardadas com PBKDF2-SHA256 (100 mil
  iterações, WebCrypto) no mock. Credenciais incorretas e e-mail inexistente dão a **mesma** resposta.
- O token fica em `localStorage` e vai em `Authorization: Bearer`. **Limitação:** sem httpOnly (não há
  servidor que defina o cookie); a CSP restritiva reduz o risco de XSS que o exporia.
- Sessão expirada (401) limpa o cache privado, pede o login de novo (modal) e **volta ao destino** depois (`safeRedirect`
  recusa URLs externas). **Logout** = desconectar o socket + zerar o cache privado (`clearPrivateCache`), então nada de um
  usuário aparece para o próximo.
- Chaves privadas do cache: `['me', userId, …]`, `['cart', …]` e `['quote', …]`. Login, logout e expiração as
  **zeram** (`resetQueries`) em vez de apagar o cache inteiro: assim as telas abertas continuam ligadas ao
  cache e seguem recebendo eventos em tempo real e invalidações (o catálogo é público e não é tocado).

## 5. Carrinho

O **servidor é a fonte do carrinho** (`staleTime: 0`). Visitante usa `X-Guest-Cart` (id em
`localStorage`); ao entrar, `POST /cart/merge` junta os itens ao carrinho da conta. Mutations são
**otimistas** com rollback e aviso se falham (a tela não mente). Cotação e cupom vêm de `POST /quotes`;
a interface só exibe, não calcula.

## 6. Estratégia de cache e retries

- Queries com chaves em fábricas; `staleTime`: catálogo e detalhe 30 s, dados privados 60 s, carrinho,
  cotação e pedido 0.
- **Retry:** até 2 tentativas com backoff exponencial, **só** para falha de rede, timeout ou 5xx.
  Nunca para 4xx. Mutations não repetem sozinhas.
- Parâmetros do catálogo vivem na URL (`validateSearch` com `default` e `catch`): link compartilhável,
  voltar do navegador correto, e resposta fora de ordem não sobrescreve a mais nova.

## 7. Reconciliação REST × Socket.IO

O REST é a verdade; o socket é um atalho. O `RealtimeSync` aplica cada evento ao cache **somente se**:

1. o `zod` valida o evento;
2. `userId`, quando presente, é o da sessão;
3. o `eventId` ainda não foi visto (dedupe);
4. a `version` é **maior** que a conhecida para aquele recurso (descarta fora de ordem e repetidos).

Ao **reconectar**, o cliente invalida e refaz as consultas ativas por REST, pois eventos podem ter
sido perdidos enquanto estava fora. Nesta ordem de confiança, um evento nunca "desfaz" um dado mais novo.

**Compra:** o pedido nasce `pending` e só vira `confirmed` ou `rejected` por resposta da simulação
(evento ou nova consulta). A interface nunca confirma sozinha. O `POST /orders` leva
`Idempotency-Key`; se a resposta se perde, reenviar com a mesma chave devolve o **mesmo** pedido, e o
envio em andamento fica guardado para ser retomado após refresh.

## 8. Decisões de UX

- **Mobile-first com 2 displays:** base mobile e um único breakpoint `lg` (1024 px) para desktop. O
  tablet (768) usa o layout mobile esticado, com grids fluidos (`auto-fill/minmax`, `clamp`).
- **Login e cadastro em modal** (centralizado no desktop; tela cheia no mobile). `/entrar` e `/cadastro`
  são atalhos que abrem o modal.
- **Skeletons com shimmer** com as dimensões do conteúdo (CLS < 0,1) e respeito a `prefers-reduced-motion`.
- **Estados completos** em toda tela de dados: carregando, vazio, erro com "Tentar de novo".
- **Acessibilidade:** teclado e foco visível, foco preso em diálogos e drawers, erros ligados aos campos,
  `aria-live` para mutations e eventos em tempo real, axe sem violação grave nas telas.
- **Mudança de valores na compra** exige nova confirmação explícita do usuário.

## 9. Segurança

CSP restritiva (`default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), `nosniff`,
`Referrer-Policy` e `Permissions-Policy` definidos em `vercel.json` e aplicados também no `vite preview`,
então os testes rodam sob os mesmos headers da produção. A CSP segue a ADR-0002 (sem `unsafe-inline` nem
`unsafe-eval`); por isso o zod roda sem JIT (seção 10). Única adição: `style-src 'self'` com **três hashes
SHA-256** (não `unsafe-inline`), que liberam exatamente os CSS que bibliotecas injetam como `<style>`: o
`sonner` (avisos, 2 blocos) e o bloqueio de rolagem do Radix quando um diálogo, drawer ou menu abre.
Sem eles, os avisos ficam sem estilo. Atualizar o `sonner` ou o Radix pode mudar os hashes: o navegador
indica o novo no console e basta trocá-lo no `vercel.json`.

## 10. Performance

Medida com Lighthouse 13 (`pnpm lighthouse`, mediana de 3 execuções, build de demonstração, cenário
padrão, mocks ligados): resultados em [`lighthouse/RESULTADOS.md`](./lighthouse/RESULTADOS.md). O que
sustenta a nota no mobile (4× CPU, 4G simulado):

- **Imagens:** WebP de 250×250 (8 a 10 KB cada), dimensões declaradas (sem CLS) e `fetchpriority="high"` na imagem do LCP.
- **JS no caminho crítico:** o modal de login (react-hook-form + Radix) só é baixado na primeira abertura
  (`AuthDialogHost`); rotas e telas pesadas são divididas por rota; o Socket.IO é um import dinâmico (fora do
  bundle inicial).
- **Chunk dos mocks:** vai em `modulepreload` (descarregado em paralelo ao app) e não leva a lista de
  sufixos públicos do `tldts` (~250 KB), que o MSW puxa para um cookie jar que não usamos (a sessão é
  Bearer). O alias está em `vite.config.ts` e a limitação em `src/mocks/shims/tldts.ts`. É poda de código
  morto de uma dependência: nenhuma imagem, fonte ou funcionalidade da entrega é removida (sem essa poda
  o Performance mobile fica em ~88).
- **zod sem JIT** (`jitless`, em `contracts/zod-config.ts`, importado primeiro no `main.tsx`): o JIT usa
  `new Function`, que a CSP (sem `unsafe-eval`) bloqueia e registra como erro. A validação é idêntica.
- **Sourcemaps** de produção ligados (depuração e auditoria de boas práticas).

O Performance mobile fica em 88 a 89 (meta 90; as outras categorias em 100 e o desktop em 100), com a justificativa em `lighthouse/RESULTADOS.md`: o LCP simulado (~3,4 s) é limitado pela
cadeia app → mocks → service worker → API → imagem, que só existe porque o "backend" roda no navegador.

## 11. Limitações conhecidas

- O "backend" roda no navegador: não há rede real, e o estado vive no `localStorage` do visitante.
- Sem rate limiting (não faria sentido sem servidor). Credenciais fictícias estão no código do mock.
- O mock só entrega eventos pelo transporte WebSocket (limitação do binding Socket.IO do MSW).
- O service worker e o `crypto.subtle` exigem contexto seguro: use `localhost` ou HTTPS.
- Token em `localStorage` (seção 4).

## 12. Desvios do layout (sem Figma)

O layout é a imagem `frontend-mkt-nfes.png`; não havia arquivo Figma. Desvios assumidos:

- **Rodapé:** sem o ícone do LinkedIn (a biblioteca de marcas usada não o inclui); "Criadores", "Aprenda" e
  vários links de rodapé e conta aparecem como "(em breve)", pois fora do escopo do enunciado.
- **Mobile sem header:** o header (landmark `banner`) é só do desktop (`lg`). No mobile, a busca fica fixa no topo
  da home, as telas internas têm o botão "Voltar" (`mobile-back-bar`) e a navegação fica na barra inferior,
  que aparece só na home (`mobile-nav`), como no frame.
- **Barra inferior mobile:** só com ícones (o texto vira `aria-label`). O botão central laranja e "Favoritos"
  existem no layout, mas ficam desabilitados ("em breve"): não têm função no enunciado e não simulam sucesso.
- **Busca (`#busca`):** no mobile fica sempre visível. No desktop fica escondida até o clique na lupa do header
  e continua aberta depois; o botão **X** (só desktop) fecha a barra, limpa o termo `q` e remove `#busca`
  da URL (sem isso a barra reabriria sozinha).
- **Pagamento com conta nova:** como no layout, a tela traz os campos de carteira (rede, endereço, tipo,
  código de indicação, ENS). Quem ainda não tem carteira preenche e salva ali mesmo (cria a principal) e
  segue para conectar e confirmar. Quem já tem usa o seletor de carteiras cadastradas.
- **Confirmação:** envelope "THANK YOU", linha de dados com divisores, cabeçalho "NFTs / Subtotal" e faixa
  laranja no fim, como no frame. Mantém subtotal e desconto (o enunciado pede itens, taxas e total).
- **Home:** além do catálogo, traz destaque, banners de promoção e "Diário da Cunhagem" (artigos fictícios,
  sem página própria: aparecem como "em breve"). A aba de avaliações e o compartilhar do detalhe seguem fora do escopo.
- **Faixa de preços do catálogo:** 0,39 a 12,38 ETH (dados fictícios), não 0,82 a 12,38.
- **Imagens:** 4 imagens (WebP 250×250) reaproveitadas entre os 9 NFTs do catálogo; a descrição (`alt`) é por NFT. A galeria do detalhe mostra as 4, com a do próprio NFT primeiro. Fonte: Roboto Mono, empacotada localmente.
- **Login em modal** nos dois displays, em vez de página no mobile.
