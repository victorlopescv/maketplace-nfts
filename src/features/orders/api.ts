import { queryOptions, useQuery } from '@tanstack/react-query'

import { OrderSchema, type Order } from '@/contracts'
import { http } from '@/shared/api/http'
import { parse } from '@/shared/api/parse'
import { useSession } from '@/shared/session/use-session'

export const orderKeys = {
  detail: (userId: string, orderId: string) => ['me', userId, 'orders', orderId] as const,
}

async function getOrder(orderId: string, signal: AbortSignal): Promise<Order> {
  const { data } = await http.get<unknown>(`/orders/${encodeURIComponent(orderId)}`, { signal })
  return parse(OrderSchema, data)
}

/** Reconciliação por REST enquanto o pedido está pendente (o socket é o caminho rápido). */
const PENDING_POLL_MS = 5000

export const orderQuery = (userId: string, orderId: string) =>
  queryOptions({
    queryKey: orderKeys.detail(userId, orderId),
    queryFn: ({ signal }) => getOrder(orderId, signal),
    staleTime: 0,
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? PENDING_POLL_MS : false),
  })

export function useOrder(orderId: string) {
  const session = useSession()
  return useQuery({ ...orderQuery(session?.userId ?? 'anon', orderId), enabled: session !== null })
}
