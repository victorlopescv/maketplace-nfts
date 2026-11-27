import { z } from 'zod'

import { EmailSchema, UsernameSchema } from './auth'
import { EthAmount, Id, IsoDate, Network, WalletType } from './common'

export const OrderStatusSchema = z.enum(['pending', 'confirmed', 'rejected'])
export type OrderStatus = z.infer<typeof OrderStatusSchema>

/** Dados do colecionador no pagamento (campos do layout "Perfil do colecionador"). */
export const BuyerSchema = z.strictObject({
  displayName: z.string().trim().min(2, 'Informe o nome de exibição').max(60),
  username: UsernameSchema,
  email: EmailSchema,
  profileName: z.string().trim().min(2, 'Informe o nome do perfil').max(60),
  note: z.string().trim().max(280, 'Máximo de 280 caracteres').optional(),
})
export type Buyer = z.input<typeof BuyerSchema>

export const CreateOrderBodySchema = z.strictObject({
  quoteId: Id,
  walletId: Id,
  network: Network,
  buyer: BuyerSchema,
})
export type CreateOrderBody = z.input<typeof CreateOrderBodySchema>

export const OrderLineSchema = z.object({
  nftId: Id,
  editionId: Id,
  name: z.string(),
  tokenId: z.string(),
  image: z.string(),
  imageAlt: z.string(),
  quantity: z.int().positive(),
  unitPrice: EthAmount,
  lineTotal: EthAmount,
})

/** Recibo: snapshot imutável do pedido. Mudanças no catálogo não o alteram. */
export const OrderSchema = z.object({
  id: Id,
  status: OrderStatusSchema,
  version: z.int().nonnegative(),
  createdAt: IsoDate,
  network: Network,
  lines: z.array(OrderLineSchema),
  subtotal: EthAmount,
  discount: EthAmount,
  networkFee: EthAmount,
  total: EthAmount,
  coupon: z.string().nullable(),
  wallet: z.object({
    id: Id,
    nickname: z.string(),
    walletType: WalletType,
    address: z.string(),
  }),
  buyer: BuyerSchema,
  txHash: z.string().nullable(),
  explorerUrl: z.string().nullable(),
  rejectionReason: z.string().nullable(),
})
export type Order = z.infer<typeof OrderSchema>
