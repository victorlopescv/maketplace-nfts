import type { QueryClient } from '@tanstack/react-query'

/**
 * Raízes de chave do cache que dependem de QUEM está logado (ou do visitante): conta, carrinho e
 * cotação. O catálogo (`['nfts']`) é público e fica como está.
 */
const PRIVATE_ROOTS = ['me', 'cart', 'quote'] as const

/**
 * Esquece os dados privados da sessão anterior (login, logout, troca de usuário e expiração).
 *
 * Usa `resetQueries`, e não `clear()`/`removeQueries()`: estes soltam do cache as consultas que
 * já estão na tela, que deixam de receber eventos em tempo real e invalidações. O reset zera o
 * dado (nada do usuário anterior sobra) mantendo a consulta ligada, e refaz as ativas com a
 * sessão nova.
 */
export function clearPrivateCache(queryClient: QueryClient): void {
  for (const root of PRIVATE_ROOTS) void queryClient.resetQueries({ queryKey: [root] })
}
