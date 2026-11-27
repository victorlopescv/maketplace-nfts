import type { Nft, Order, Quote, Wallet } from '@/contracts'

export type UserRecord = {
  id: string
  username: string
  displayName: string
  email: string
  ensName: string
  walletNickname: string
  avatarUrl: string | null
  passwordHash: string
  passwordSalt: string
}

export type SessionRecord = { userId: string; expiresAt: number }

export type CartLine = {
  id: string
  nftId: string
  editionId: string
  quantity: number
  /** Preço que o usuário viu ao adicionar; base do aviso "preço mudou". */
  priceAtAdd: string
}

export type CartRecord = {
  id: string
  version: number
  lines: CartLine[]
  couponCode: string | null
}

export type WalletRecord = Wallet & { userId: string }

export type QuoteRecord = {
  quote: Quote
  ownerKey: string
  cartVersion: number
  /** Versão de cada NFT cotado; se mudar, a cotação fica desatualizada. */
  nftVersions: Record<string, number>
  expiresAt: number
}

export type OrderRecord = {
  order: Order
  userId: string
  /** Instante em que o pedido pendente se resolve (avaliação preguiçosa). */
  resolveAt: number | null
  outcome: 'confirmed' | 'rejected'
}

export type IdempotencyRecord = { fingerprint: string; orderId: string }

/** Estado inteiro do "backend" simulado (serializável em JSON para o localStorage). */
export type DbState = {
  seedVersion: number
  scenarioId: string
  seq: number
  nfts: Record<string, Nft>
  users: Record<string, UserRecord>
  sessions: Record<string, SessionRecord>
  favorites: Record<string, string[]>
  carts: Record<string, CartRecord>
  wallets: WalletRecord[]
  quotes: Record<string, QuoteRecord>
  orders: Record<string, OrderRecord>
  idempotency: Record<string, IdempotencyRecord>
}
