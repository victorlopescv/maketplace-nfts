import { z } from 'zod'

export const Id = z.string().min(1).max(64)

/** ETH como string decimal (até 18 casas). Nunca `number`: precisão exata (enunciado §3). */
export const EthAmount = z.string().regex(/^\d+(\.\d{1,18})?$/, 'Valor em ETH inválido')
export type EthAmount = z.infer<typeof EthAmount>

export const IsoDate = z.iso.datetime()

export const Network = z.enum(['ethereum', 'polygon', 'solana'])
export type Network = z.infer<typeof Network>

export const WalletType = z.enum(['metamask', 'walletconnect', 'coinbase'])
export type WalletType = z.infer<typeof WalletType>

/** Envelope de listas paginadas. */
export function pageOf<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    page: z.int().positive(),
    pageSize: z.int().positive(),
    total: z.int().nonnegative(),
    totalPages: z.int().nonnegative(),
  })
}
