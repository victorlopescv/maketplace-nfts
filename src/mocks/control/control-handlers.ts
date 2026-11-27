import { HttpResponse, http } from 'msw'
import { z } from 'zod'

import { EthAmount } from '@/contracts'

import { fail } from '../core/errors'
import { currentScenario, resetDb, switchScenario } from '../db/database'
import { runtime } from '../db/runtime'
import { param, parseBody } from '../http/guard'
import { CONTROL, route } from '../http/route'
import { SCENARIOS, listScenarios } from '../scenarios'
import {
  connectionsView,
  dropConnections,
  emitDuplicateOfLast,
  emitStaleNftEvent,
} from '../realtime/socket-handler'
import { expireAllSessions } from '../services/auth-service'
import { patchNft } from '../services/admin-service'
import { resolveOrder } from '../services/order-service'

const ScenarioBody = z.strictObject({ id: z.string() })
const NftPatchBody = z.strictObject({
  price: EthAmount.optional(),
  available: z.record(z.string(), z.int().nonnegative()).optional(),
})
const FailureBody = z.strictObject({
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).optional(),
  match: z.string().startsWith('/'),
  status: z.int().min(400).max(599).default(503),
  times: z.int().positive().default(1),
})

function stateView() {
  const scenario = currentScenario()
  return {
    scenario: { id: scenario.id, label: scenario.label, description: scenario.description },
    scenarios: listScenarios().map(({ id, label, description }) => ({ id, label, description })),
    realtime: connectionsView(),
  }
}

/**
 * API de controle do mock (`/__mock/*`): é o único jeito de testes e do painel mudarem o
 * "servidor". Eventos em tempo real saem daqui pelo socket, nunca direto na UI.
 */
export const controlHandlers = [
  http.get(
    `${CONTROL}/state`,
    route(() => HttpResponse.json(stateView()), { control: true }),
  ),
  http.post(
    `${CONTROL}/reset`,
    route(
      async () => {
        await resetDb()
        return HttpResponse.json(stateView())
      },
      { control: true },
    ),
  ),
  http.post(
    `${CONTROL}/scenario`,
    route(
      async ({ request }) => {
        const body = await parseBody(request, ScenarioBody)
        if (!SCENARIOS.has(body.id)) {
          throw fail.validation([{ field: 'id', message: 'Cenário desconhecido' }])
        }
        await switchScenario(body.id)
        return HttpResponse.json(stateView())
      },
      { control: true },
    ),
  ),
  http.patch(
    `${CONTROL}/nfts/:id`,
    route(
      async ({ request, params }) => {
        const body = await parseBody(request, NftPatchBody)
        const patch = {
          ...(body.price === undefined ? {} : { price: body.price }),
          ...(body.available === undefined ? {} : { available: body.available }),
        }
        return HttpResponse.json(patchNft(param(params, 'id'), patch))
      },
      { control: true },
    ),
  ),
  http.post(
    `${CONTROL}/orders/:id/resolve`,
    route(
      ({ params }) => {
        const record = resolveOrder(param(params, 'id'))
        if (!record) throw fail.notFound('Pedido não encontrado')
        return HttpResponse.json({ status: record.order.status })
      },
      { control: true },
    ),
  ),
  // Tempo real: tudo passa pelo socket (nunca direto na UI). Testes só chamam estes controles.
  http.post(
    `${CONTROL}/realtime/drop`,
    route(() => HttpResponse.json({ dropped: dropConnections() }), { control: true }),
  ),
  http.post(
    `${CONTROL}/realtime/duplicate-last`,
    route(() => HttpResponse.json({ sent: emitDuplicateOfLast() }), { control: true }),
  ),
  http.post(
    `${CONTROL}/realtime/emit-stale`,
    route(() => HttpResponse.json({ sent: emitStaleNftEvent() }), { control: true }),
  ),
  http.post(
    `${CONTROL}/session/expire`,
    route(() => HttpResponse.json({ expired: expireAllSessions() }), { control: true }),
  ),
  http.post(
    `${CONTROL}/failures`,
    route(
      async ({ request }) => {
        const body = await parseBody(request, FailureBody)
        runtime.inject({
          method: body.method,
          match: body.match,
          status: body.status,
          times: body.times,
        })
        return new HttpResponse(null, { status: 204 })
      },
      { control: true },
    ),
  ),
  http.delete(
    `${CONTROL}/failures`,
    route(
      () => {
        runtime.clearInjected()
        return new HttpResponse(null, { status: 204 })
      },
      { control: true },
    ),
  ),
]
