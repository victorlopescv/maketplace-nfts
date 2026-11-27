export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/** Falha as primeiras `times` chamadas que casam (depois responde normal). */
export type FailureRule = {
  method?: HttpMethod
  /** Prefixo do caminho (ex.: `/api/nfts`). */
  match: string
  status: number
  times: number
}

/** A primeira(s) `count` chamada(s) ao caminho demoram `ms` (respostas fora de ordem). */
export type DelayRule = { match: string; count: number; ms: number }

export type NetworkConditions = {
  latencyMs: { min: number; max: number }
  /** `true` = falha de conexão (sem resposta). */
  offline: boolean
  failures: FailureRule[]
  delayFirst: DelayRule[]
}

export type Scenario = {
  id: string
  label: string
  description: string
  /** Semente do PRNG (latência variável e fixtures). */
  seed: number
  catalog: 'full' | 'empty'
  network: NetworkConditions
  auth: {
    /** Após N requisições autenticadas, a sessão expira (uma vez por login). */
    expireSessionAfterRequests: number | null
    /** Todo cadastro responde conflito de e-mail. */
    forceEmailTaken: boolean
  }
  /** Prefixos de caminho que respondem 403 para usuário autenticado. */
  forbiddenPaths: string[]
  wallet: { connectOutcome: 'connected' | 'rejected' }
  checkout: {
    /** Muda preço ou esgota um item do carrinho ao criar o pedido (1ª vez). */
    mutateAtOrder: 'price' | 'sold-out' | null
    outcome: 'confirmed' | 'rejected'
    /** Tempo até o pedido pendente se resolver. */
    resolveDelayMs: number
    /** Cria o pedido e responde com timeout (recuperação por idempotência). */
    timeoutAfterCreate: boolean
  }
}
