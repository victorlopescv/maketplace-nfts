import { z } from 'zod'

import { EthAmount, Id, IsoDate } from './common'
import { OrderStatusSchema } from './order'

const base = {
  /** Identidade estável: o cliente descarta repetidos. */
  eventId: Id,
  resource: z.object({ type: z.enum(['nft', 'order']), id: Id }),
  /** Versão do recurso: o cliente ignora eventos com versão ≤ à conhecida. */
  version: z.int().nonnegative(),
  occurredAt: IsoDate,
  /** Presente em eventos privados; o cliente descarta se não for o usuário da sessão. */
  userId: Id.optional(),
}

export const NftUpdatedEventSchema = z.object({
  ...base,
  type: z.literal('nft.updated'),
  data: z.object({
    price: EthAmount,
    editions: z.array(z.object({ id: Id, available: z.int().nonnegative() })),
  }),
})
export type NftUpdatedEvent = z.infer<typeof NftUpdatedEventSchema>

export const OrderUpdatedEventSchema = z.object({
  ...base,
  type: z.literal('order.updated'),
  data: z.object({
    status: OrderStatusSchema,
    txHash: z.string().nullable(),
    rejectionReason: z.string().nullable(),
  }),
})
export type OrderUpdatedEvent = z.infer<typeof OrderUpdatedEventSchema>

export const RealtimeEventSchema = z.discriminatedUnion('type', [
  NftUpdatedEventSchema,
  OrderUpdatedEventSchema,
])
export type RealtimeEvent = z.infer<typeof RealtimeEventSchema>
