import type { Scenario } from './types'

const BASE: Omit<Scenario, 'id' | 'label' | 'description'> = {
  seed: 20_261_127,
  catalog: 'full',
  network: { latencyMs: { min: 30, max: 90 }, offline: false, failures: [], delayFirst: [] },
  auth: { expireSessionAfterRequests: null, forceEmailTaken: false },
  forbiddenPaths: [],
  wallet: { connectOutcome: 'connected' },
  checkout: {
    mutateAtOrder: null,
    outcome: 'confirmed',
    resolveDelayMs: 1500,
    timeoutAfterCreate: false,
  },
}

function define(
  id: string,
  label: string,
  description: string,
  overrides: Partial<Omit<Scenario, 'id' | 'label' | 'description'>> = {},
): Scenario {
  return { ...BASE, ...overrides, id, label, description }
}

const LIST: readonly Scenario[] = [
  define('default', 'Padrão', 'Sucesso, latência baixa, pagamento confirmado.'),
  define('empty-catalog', 'Catálogo vazio', 'Nenhum NFT: estado vazio de todas as listas.', {
    catalog: 'empty',
  }),
  define('slow', 'Rede lenta', 'Latência variável de 1,5 a 3 s (semente fixa).', {
    network: { ...BASE.network, latencyMs: { min: 1500, max: 3000 } },
  }),
  define(
    'out-of-order',
    'Respostas fora de ordem',
    'A 1ª busca do catálogo responde depois da 2ª.',
    {
      network: { ...BASE.network, delayFirst: [{ match: '/api/nfts', count: 1, ms: 1800 }] },
    },
  ),
  define('offline', 'Sem conexão', 'Toda requisição falha por falta de conexão.', {
    network: { ...BASE.network, offline: true },
  }),
  define(
    'server-errors',
    'Erros 503',
    'As 2 primeiras chamadas de catálogo e favoritos falham com 503.',
    {
      network: {
        ...BASE.network,
        failures: [
          { match: '/api/nfts', status: 503, times: 2 },
          { match: '/api/me/favorites', method: 'PUT', status: 503, times: 2 },
        ],
      },
    },
  ),
  define('session-expired', 'Sessão expira', 'A sessão expira após 3 requisições autenticadas.', {
    auth: { expireSessionAfterRequests: 3, forceEmailTaken: false },
  }),
  define('forbidden', 'Sem permissão', 'Carteiras respondem 403 para o usuário autenticado.', {
    forbiddenPaths: ['/api/me/wallets'],
  }),
  define('register-conflict', 'Conflito de cadastro', 'Todo cadastro responde e-mail já em uso.', {
    auth: { expireSessionAfterRequests: null, forceEmailTaken: true },
  }),
  define('wallet-rejected', 'Carteira recusa', 'A conexão da carteira é recusada.', {
    wallet: { connectOutcome: 'rejected' },
  }),
  define(
    'price-change-at-checkout',
    'Preço muda no checkout',
    'O preço de um item sobe ao criar o pedido.',
    {
      checkout: { ...BASE.checkout, mutateAtOrder: 'price' },
    },
  ),
  define('sold-out-at-checkout', 'Esgota no checkout', 'Uma edição esgota ao criar o pedido.', {
    checkout: { ...BASE.checkout, mutateAtOrder: 'sold-out' },
  }),
  define(
    'order-timeout-then-recover',
    'Timeout após criar pedido',
    'O pedido é criado e a resposta dá timeout; reenviar com a mesma chave recupera o pedido.',
    {
      checkout: { ...BASE.checkout, timeoutAfterCreate: true },
    },
  ),
  define('payment-confirmed', 'Pagamento confirmado', 'O pedido pendente se confirma.', {
    checkout: { ...BASE.checkout, outcome: 'confirmed' },
  }),
  define('payment-rejected', 'Pagamento recusado', 'O pedido pendente é recusado.', {
    checkout: { ...BASE.checkout, outcome: 'rejected' },
  }),
]

export const SCENARIOS: ReadonlyMap<string, Scenario> = new Map(LIST.map((s) => [s.id, s]))
export const DEFAULT_SCENARIO_ID = 'default'

export function listScenarios(): readonly Scenario[] {
  return LIST
}

export function getScenario(id: string): Scenario {
  return (
    SCENARIOS.get(id) ?? SCENARIOS.get(DEFAULT_SCENARIO_ID) ?? LIST[0] ?? define('default', '', '')
  )
}
