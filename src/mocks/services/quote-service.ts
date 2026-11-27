import type { Network, Quote, QuoteIssue, QuoteLine } from '@/contracts'
import { addEth, compareEth, mulEth, percentOfEth, subEth, sumEth } from '@/shared/lib/eth'

import { clock } from '../core/clock'
import { fail } from '../core/errors'
import { commit, db, nextId } from '../db/database'
import { activeCoupon, cartFor, type CartOwner } from './cart-service'

export const QUOTE_TTL_MS = 5 * 60 * 1000
const MAX_STORED_QUOTES = 50

/** Taxa de rede fixa por rede (simulação). */
export const NETWORK_FEES: Record<Network, string> = {
  ethereum: '0.016',
  polygon: '0.002',
  solana: '0.0005',
}

/**
 * Cotação: preços atuais do catálogo, desconto do cupom, taxa de rede e total.
 * `issues` avisa o que mudou ou faltou desde que o usuário montou o carrinho.
 */
export function createQuote(owner: CartOwner, network: Network): Quote {
  const cart = cartFor(owner)
  if (cart.lines.length === 0) {
    throw fail.validation([{ field: 'cart', message: 'Seu carrinho está vazio' }], 'Carrinho vazio')
  }

  const lines: QuoteLine[] = []
  const issues: QuoteIssue[] = []
  const nftVersions: Record<string, number> = {}

  for (const line of cart.lines) {
    const nft = db().nfts[line.nftId]
    const edition = nft?.editions.find((item) => item.id === line.editionId)
    if (!nft || !edition) continue
    nftVersions[nft.id] = nft.version
    lines.push({
      itemId: line.id,
      nftId: nft.id,
      editionId: edition.id,
      name: nft.name,
      tokenId: nft.tokenId,
      image: nft.images[0] ?? '',
      imageAlt: nft.imageAlt,
      quantity: line.quantity,
      unitPrice: nft.price,
      lineTotal: mulEth(nft.price, line.quantity),
    })

    if (compareEth(nft.price, line.priceAtAdd) !== 0) {
      issues.push({
        type: 'PRICE_CHANGED',
        itemId: line.id,
        nftId: nft.id,
        message: `O preço de ${nft.name} mudou de ${line.priceAtAdd} para ${nft.price} ETH`,
        previousPrice: line.priceAtAdd,
        currentPrice: nft.price,
      })
    }
    if (edition.available === 0) {
      issues.push({
        type: 'EDITION_UNAVAILABLE',
        itemId: line.id,
        nftId: nft.id,
        message: `A edição ${edition.label} de ${nft.name} esgotou`,
        available: 0,
      })
    } else if (line.quantity > edition.available) {
      issues.push({
        type: 'OUT_OF_STOCK',
        itemId: line.id,
        nftId: nft.id,
        message: `Restam ${edition.available} unidades de ${nft.name} (${edition.label})`,
        available: edition.available,
      })
    }
  }

  const coupon = activeCoupon(cart.couponCode)
  const subtotal = sumEth(lines.map((line) => line.lineTotal))
  const discount = coupon ? percentOfEth(subtotal, coupon.percent) : '0'
  const networkFee = NETWORK_FEES[network]
  const total = addEth(subEth(subtotal, discount), networkFee)

  const quote: Quote = {
    quoteId: nextId('quote'),
    version: cart.version,
    network,
    lines,
    subtotal,
    discount,
    networkFee,
    total,
    coupon: coupon ? { code: coupon.code, percent: coupon.percent } : null,
    expiresAt: new Date(clock.now() + QUOTE_TTL_MS).toISOString(),
    issues,
  }

  const quotes = db().quotes
  quotes[quote.quoteId] = {
    quote,
    ownerKey: owner.key,
    cartVersion: cart.version,
    nftVersions,
    expiresAt: clock.now() + QUOTE_TTL_MS,
  }
  const ids = Object.keys(quotes)
  for (const id of ids.slice(0, Math.max(0, ids.length - MAX_STORED_QUOTES))) {
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete quotes[id]
  }
  commit()
  return quote
}
