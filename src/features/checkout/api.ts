import { useMutation, useQueryClient } from '@tanstack/react-query'

import { OrderSchema, type CreateOrderBody, type Order } from '@/contracts'
import { cartKeys, quoteKeys } from '@/features/cart'
import { orderKeys } from '@/features/orders'
import { isApiError } from '@/shared/api/api-error'
import { http } from '@/shared/api/http'
import { parse } from '@/shared/api/parse'
import { checkoutAttempt } from '@/shared/session/checkout-attempt'
import { useSession } from '@/shared/session/use-session'

const MAX_SENDS = 3
const RETRY_DELAY_MS = 500

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

async function postOrder(key: string, body: CreateOrderBody): Promise<Order> {
  const { data } = await http.post<unknown>('/orders', body, {
    headers: { 'Idempotency-Key': key },
  })
  return parse(OrderSchema, data)
}

/**
 * Envia o pedido; em rede, timeout ou 5xx reenvia com a MESMA chave de idempotência (o servidor
 * devolve o mesmo pedido, sem criar outro). Erros 4xx não são reenviados.
 */
async function sendWithRecovery(key: string, body: CreateOrderBody): Promise<Order> {
  let last: unknown
  for (let send = 0; send < MAX_SENDS; send += 1) {
    try {
      return await postOrder(key, body)
    } catch (error) {
      last = error
      if (!(isApiError(error) && error.retryable)) throw error
      await wait(RETRY_DELAY_MS * (send + 1))
    }
  }
  throw last instanceof Error ? last : new Error('Falha ao enviar o pedido')
}

/** Erros em que a tentativa não pode ser reaproveitada: a próxima compra usa chave nova. */
const FINAL_CODES = ['QUOTE_OUTDATED', 'IDEMPOTENCY_MISMATCH', 'OUT_OF_STOCK', 'VALIDATION_ERROR']

/**
 * Criar pedido, idempotente: a chave nasce junto com o conteúdo (`fingerprint`) e fica no
 * sessionStorage. Repetir o clique ou reenviar depois de um timeout/refresh reaproveita a
 * chave. Falha de negócio (valores mudaram, sem estoque) descarta a tentativa.
 */
export function useCreateOrder() {
  const queryClient = useQueryClient()
  const session = useSession()
  const userId = session?.userId ?? ''

  return useMutation({
    mutationFn: async (body: CreateOrderBody): Promise<Order> => {
      const fingerprint = JSON.stringify(body)
      const previous = checkoutAttempt.get(userId)
      const key = previous?.fingerprint === fingerprint ? previous.key : crypto.randomUUID()
      checkoutAttempt.set(userId, { key, fingerprint, body })
      const order = await sendWithRecovery(key, body)
      checkoutAttempt.set(userId, { key, fingerprint, body, orderId: order.id })
      return order
    },
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(userId, order.id), order)
    },
    onError: (error) => {
      if (isApiError(error) && FINAL_CODES.includes(error.code)) {
        checkoutAttempt.clear(userId)
        // A cotação e o carrinho do servidor mudaram: busca os valores atuais.
        void queryClient.invalidateQueries({ queryKey: quoteKeys.all })
        void queryClient.invalidateQueries({ queryKey: cartKeys.all })
      }
    },
  })
}
