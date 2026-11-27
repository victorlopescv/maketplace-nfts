import { HttpResponse, http } from 'msw'

import { CreateOrderBodySchema } from '@/contracts'

import { currentScenario } from '../db/database'
import { createOrder, getOrder } from '../services/order-service'
import { param, parseBody, requireSession } from './guard'
import { API, route } from './route'

/** Cenário `order-timeout-then-recover`: a resposta demora mais que o timeout do cliente. */
const TIMEOUT_AFTER_CREATE_MS = 15_000

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

export const orderHandlers = [
  http.post(
    `${API}/orders`,
    route(async ({ request }) => {
      const { user } = requireSession(request)
      const body = await parseBody(request, CreateOrderBodySchema)
      const { order, created } = createOrder(user.id, request.headers.get('Idempotency-Key'), body)
      // O pedido JÁ foi criado; só a resposta demora. Reenviar com a mesma chave recupera o mesmo pedido.
      if (created && currentScenario().checkout.timeoutAfterCreate)
        await wait(TIMEOUT_AFTER_CREATE_MS)
      return HttpResponse.json(order, { status: created ? 201 : 200 })
    }),
  ),
  http.get(
    `${API}/orders/:id`,
    route(({ request, params }) => {
      const { user } = requireSession(request)
      return HttpResponse.json(getOrder(user.id, param(params, 'id')))
    }),
  ),
]
