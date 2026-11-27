import { QueryClient } from '@tanstack/react-query'

import { isApiError } from '@/shared/api/api-error'

const MAX_QUERY_RETRIES = 2

/**
 * Política de cache e retries (documentada em ARCHITECTURE.md):
 * - queries: até 2 tentativas com backoff, só para rede, timeout ou 5xx (nunca 4xx);
 * - mutations: sem retry (o POST de pedido reenvia por conta própria, com a mesma chave);
 * - `staleTime` é definido por consulta (catálogo 30 s, privados 60 s, carrinho e cotação 0).
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) =>
        failureCount < MAX_QUERY_RETRIES && isApiError(error) && error.retryable,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 5000),
    },
    mutations: { retry: 0 },
  },
})
