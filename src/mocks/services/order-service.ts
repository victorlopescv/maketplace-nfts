import type { z } from 'zod'

import { type CreateOrderBodySchema, type Order, type Quote } from '@/contracts'
import { addEth, percentOfEth } from '@/shared/lib/eth'

import { clock } from '../core/clock'
import { fail } from '../core/errors'
import { createRng } from '../core/rng'
import { commit, currentScenario, db, nextId, onReady } from '../db/database'
import { runtime } from '../db/runtime'
import type { OrderRecord } from '../db/types'
import { eventBus } from '../realtime/event-bus'
import { publishNftUpdated } from './admin-service'
import { cartFor, userOwner } from './cart-service'
import { createQuote } from './quote-service'

type CreateOrderBody = z.infer<typeof CreateOrderBodySchema>

export type CreateOrderResult = { order: Order; created: boolean }

const KEY_PATTERN = /^[A-Za-z0-9-]{8,80}$/
const EXPLORER_BASE = 'https://etherscan.io/tx/'

const scheduled = new Set<string>()

function snapshotOf(record: OrderRecord): Order {
  return record.order
}

function publishOrder(record: OrderRecord): void {
  const { order } = record
  eventBus.publish({
    eventId: nextId('evt'),
    type: 'order.updated',
    resource: { type: 'order', id: order.id },
    version: order.version,
    occurredAt: clock.iso(),
    userId: record.userId,
    data: {
      status: order.status,
      txHash: order.txHash,
      rejectionReason: order.rejectionReason,
    },
  })
}

/** Hash de transação simulado e determinístico (derivado do id do pedido). */
function fakeTxHash(orderId: string): string {
  let seed = 0
  for (const char of orderId) seed = (seed * 31 + char.charCodeAt(0)) >>> 0
  const rng = createRng(seed)
  let hex = ''
  for (let index = 0; index < 64; index += 1) hex += Math.floor(rng() * 16).toString(16)
  return `0x${hex}`
}

function reject(record: OrderRecord, reason: string): void {
  record.order = {
    ...record.order,
    status: 'rejected',
    version: record.order.version + 1,
    rejectionReason: reason,
  }
  record.resolveAt = null
  commit()
  publishOrder(record)
}

/** Confirma o pedido: baixa o estoque, publica `nft.updated` e remove do carrinho SÓ o comprado. */
function confirm(record: OrderRecord): void {
  const { order } = record
  const nfts = db().nfts

  for (const line of order.lines) {
    const edition = nfts[line.nftId]?.editions.find((item) => item.id === line.editionId)
    if (!edition || edition.available < line.quantity) {
      reject(record, 'A edição esgotou antes da confirmação.')
      return
    }
  }
  for (const line of order.lines) {
    const nft = nfts[line.nftId]
    const edition = nft?.editions.find((item) => item.id === line.editionId)
    if (!nft || !edition) continue
    edition.available -= line.quantity
    nft.version += 1
    publishNftUpdated(nft)
  }

  const cart = cartFor(userOwner(record.userId))
  for (const line of order.lines) {
    const item = cart.lines.find(
      (entry) => entry.nftId === line.nftId && entry.editionId === line.editionId,
    )
    if (!item) continue
    item.quantity -= line.quantity
  }
  cart.lines = cart.lines.filter((item) => item.quantity > 0)
  cart.version += 1

  const txHash = fakeTxHash(order.id)
  record.order = {
    ...order,
    status: 'confirmed',
    version: order.version + 1,
    txHash,
    explorerUrl: `${EXPLORER_BASE}${txHash}`,
  }
  record.resolveAt = null
  commit()
  publishOrder(record)
}

/** Resolve um pedido pendente agora (timer, leitura vencida ou controle de teste). */
export function resolveOrder(orderId: string): OrderRecord | null {
  const record = db().orders[orderId]
  if (!record) return null
  if (record.order.status !== 'pending') return record // estados terminais são imutáveis
  if (record.outcome === 'confirmed') confirm(record)
  else reject(record, 'Pagamento recusado pela carteira (simulação).')
  return record
}

function schedule(record: OrderRecord): void {
  const id = record.order.id
  if (record.resolveAt === null || scheduled.has(id)) return
  scheduled.add(id)
  const delay = Math.max(0, record.resolveAt - clock.now())
  setTimeout(() => {
    scheduled.delete(id)
    resolveOrder(id)
  }, delay)
}

/** Avaliação preguiçosa: se o prazo venceu (timer perdido por refresh), resolve na leitura. */
function refresh(record: OrderRecord): OrderRecord {
  if (
    record.order.status === 'pending' &&
    record.resolveAt !== null &&
    record.resolveAt <= clock.now()
  ) {
    resolveOrder(record.order.id)
  }
  return record
}

/** Após recarregar a página, os pedidos pendentes voltam a ter timer. */
onReady(() => {
  for (const record of Object.values(db().orders)) {
    if (record.order.status === 'pending') schedule(record)
  }
})

/** Cenário `price-change-at-checkout` / `sold-out-at-checkout`: muda o catálogo ao criar o 1º pedido. */
function applyScenarioMutation(userId: string): void {
  const mode = currentScenario().checkout.mutateAtOrder
  if (!mode || runtime.hitFailure(`mutate-order:${userId}`) > 1) return
  const line = cartFor(userOwner(userId)).lines[0]
  const nft = line ? db().nfts[line.nftId] : undefined
  if (!line || !nft) return
  if (mode === 'price') {
    nft.price = addEth(nft.price, percentOfEth(nft.price, 10))
  } else {
    const edition = nft.editions.find((item) => item.id === line.editionId)
    if (edition) edition.available = 0
  }
  nft.version += 1
  commit()
  publishNftUpdated(nft)
}

function isOutdated(
  stored: { cartVersion: number; nftVersions: Record<string, number>; expiresAt: number },
  userId: string,
): boolean {
  if (stored.expiresAt <= clock.now()) return true
  if (stored.cartVersion !== cartFor(userOwner(userId)).version) return true
  return Object.entries(stored.nftVersions).some(
    ([nftId, version]) => db().nfts[nftId]?.version !== version,
  )
}

/**
 * Cria o pedido (idempotente). Mesma chave + mesmo conteúdo = mesmo pedido, sem criar outro.
 * Mesma chave + conteúdo diferente = 409. Revalida cotação, estoque, carteira e rede ANTES.
 */
export function createOrder(
  userId: string,
  key: string | null,
  body: CreateOrderBody,
): CreateOrderResult {
  if (!key || !KEY_PATTERN.test(key)) {
    throw fail.validation([
      { field: 'Idempotency-Key', message: 'Envie a chave de idempotência (8 a 80 caracteres).' },
    ])
  }
  const idempotencyKey = `${userId}:${key}`
  const fingerprint = JSON.stringify(body)
  const known = db().idempotency[idempotencyKey]
  if (known) {
    if (known.fingerprint !== fingerprint) {
      throw fail.conflict('IDEMPOTENCY_MISMATCH', 'Esta chave já foi usada com outro conteúdo.')
    }
    const existing = db().orders[known.orderId]
    if (existing) return { order: snapshotOf(refresh(existing)), created: false }
  }

  const wallet = db().wallets.find((item) => item.id === body.walletId && item.userId === userId)
  if (!wallet) throw fail.notFound('Carteira não encontrada')
  if (wallet.connection !== 'connected') {
    throw fail.validation([
      { field: 'walletId', message: 'Conecte a carteira antes de finalizar.' },
    ])
  }
  if (wallet.network !== body.network) {
    throw fail.validation([
      { field: 'network', message: 'A carteira selecionada está em outra rede.' },
    ])
  }

  applyScenarioMutation(userId)

  const stored = db().quotes[body.quoteId]
  if (stored?.ownerKey !== userOwner(userId).key) {
    throw fail.validation([{ field: 'quoteId', message: 'Cotação desconhecida. Revise o pedido.' }])
  }
  if (stored.quote.network !== body.network) {
    throw fail.validation([
      { field: 'network', message: 'A rede difere da cotação. Revise o pedido.' },
    ])
  }
  if (isOutdated(stored, userId)) {
    const fresh: Quote = createQuote(userOwner(userId), body.network)
    throw fail.quoteOutdated(fresh)
  }
  const blocking = stored.quote.issues.find((issue) => issue.type !== 'PRICE_CHANGED')
  if (blocking) throw fail.outOfStock(blocking.available ?? 0)

  const { quote } = stored
  const id = nextId('ord')
  const scenario = currentScenario().checkout
  const order: Order = {
    id,
    status: 'pending',
    version: 1,
    createdAt: clock.iso(),
    network: quote.network,
    lines: quote.lines.map((line) => ({
      nftId: line.nftId,
      editionId: line.editionId,
      name: line.name,
      tokenId: line.tokenId,
      image: line.image,
      imageAlt: line.imageAlt,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      lineTotal: line.lineTotal,
    })),
    subtotal: quote.subtotal,
    discount: quote.discount,
    networkFee: quote.networkFee,
    total: quote.total,
    coupon: quote.coupon?.code ?? null,
    wallet: {
      id: wallet.id,
      nickname: wallet.nickname,
      walletType: wallet.walletType,
      address: wallet.address,
    },
    buyer: body.buyer,
    txHash: null,
    explorerUrl: null,
    rejectionReason: null,
  }
  const record: OrderRecord = {
    order,
    userId,
    resolveAt: clock.now() + scenario.resolveDelayMs,
    outcome: scenario.outcome,
  }
  db().orders[id] = record
  db().idempotency[idempotencyKey] = { fingerprint, orderId: id }
  commit()
  schedule(record)
  publishOrder(record) // v1: pendente
  return { order, created: true }
}

/** `GET /orders/:id`: só o dono vê (id alheio responde 404). */
export function getOrder(userId: string, orderId: string): Order {
  const record = db().orders[orderId]
  if (record?.userId !== userId) throw fail.notFound('Pedido não encontrado')
  return snapshotOf(refresh(record))
}
