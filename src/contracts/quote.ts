import { z } from 'zod'

import { EthAmount, Id, IsoDate, Network } from './common'

export const QuoteIssueSchema = z.object({
  type: z.enum(['PRICE_CHANGED', 'OUT_OF_STOCK', 'EDITION_UNAVAILABLE']),
  itemId: Id,
  nftId: Id,
  message: z.string(),
  previousPrice: EthAmount.optional(),
  currentPrice: EthAmount.optional(),
  available: z.int().nonnegative().optional(),
})
export type QuoteIssue = z.infer<typeof QuoteIssueSchema>

export const QuoteLineSchema = z.object({
  itemId: Id,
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
export type QuoteLine = z.infer<typeof QuoteLineSchema>

/** Cotação: a API é a referência para finalizar o pedido (enunciado §3). */
export const QuoteSchema = z.object({
  quoteId: Id,
  version: z.int().nonnegative(),
  network: Network,
  lines: z.array(QuoteLineSchema),
  subtotal: EthAmount,
  discount: EthAmount,
  networkFee: EthAmount,
  total: EthAmount,
  coupon: z.object({ code: z.string(), percent: z.int().positive() }).nullable(),
  expiresAt: IsoDate,
  issues: z.array(QuoteIssueSchema),
})
export type Quote = z.infer<typeof QuoteSchema>

export const QuoteBodySchema = z.strictObject({ network: Network.default('ethereum') })
export type QuoteBody = z.input<typeof QuoteBodySchema>
