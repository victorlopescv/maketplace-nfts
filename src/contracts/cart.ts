import { z } from 'zod'

import { EthAmount, Id, Network } from './common'

/** Limite por linha (NFT + edição), além da disponibilidade. */
export const MAX_QUANTITY_PER_LINE = 10

const Quantity = z
  .int('A quantidade deve ser um número inteiro')
  .min(1, 'A quantidade mínima é 1')
  .max(MAX_QUANTITY_PER_LINE, `A quantidade máxima é ${MAX_QUANTITY_PER_LINE}`)

export const CartItemSchema = z.object({
  id: Id,
  nftId: Id,
  editionId: Id,
  quantity: z.int().positive(),
  name: z.string(),
  tokenId: z.string(),
  image: z.string(),
  imageAlt: z.string(),
  editionLabel: z.string(),
  network: Network,
  /** Preço atual do catálogo (pode ter mudado desde que o item entrou no carrinho). */
  unitPrice: EthAmount,
  /** Unidades disponíveis da edição agora. */
  available: z.int().nonnegative(),
})
export type CartItem = z.infer<typeof CartItemSchema>

export const AppliedCouponSchema = z.object({ code: z.string(), percent: z.int().positive() })

export const CartSchema = z.object({
  id: Id,
  /** Incrementa a cada alteração do carrinho; compõe a chave da cotação. */
  version: z.int().nonnegative(),
  items: z.array(CartItemSchema),
  coupon: AppliedCouponSchema.nullable(),
})
export type Cart = z.infer<typeof CartSchema>

export const AddCartItemBodySchema = z.strictObject({
  nftId: Id,
  editionId: Id,
  quantity: Quantity,
})
export type AddCartItemBody = z.input<typeof AddCartItemBodySchema>

export const UpdateCartItemBodySchema = z.strictObject({ quantity: Quantity })
export type UpdateCartItemBody = z.input<typeof UpdateCartItemBodySchema>

export const CouponBodySchema = z.strictObject({
  code: z.string().trim().min(1, 'Informe o código').max(32, 'Código muito longo'),
})
export type CouponBody = z.input<typeof CouponBodySchema>

/** Junta o carrinho do visitante ao do usuário autenticado. */
export const MergeCartBodySchema = z.strictObject({ guestCartId: Id })
export type MergeCartBody = z.input<typeof MergeCartBodySchema>
