import type { z } from 'zod'

import {
  MAX_QUANTITY_PER_LINE,
  type AddCartItemBodySchema,
  type Cart,
  type CartItem,
} from '@/contracts'

import { clock } from '../core/clock'
import { DomainError, fail } from '../core/errors'
import { commit, db, nextId } from '../db/database'
import type { CartLine, CartRecord } from '../db/types'
import { COUPONS, type CouponFixture } from '../fixtures/coupons'

/** Dono do carrinho: usuário autenticado ou visitante (`X-Guest-Cart`). */
export type CartOwner = { key: string; id: string; userId: string | null }

export function userOwner(userId: string): CartOwner {
  return { key: `user:${userId}`, id: `cart-${userId}`, userId }
}

export function guestOwner(guestId: string): CartOwner {
  return { key: `guest:${guestId}`, id: guestId, userId: null }
}

export function cartFor(owner: CartOwner): CartRecord {
  const carts = db().carts
  const existing = carts[owner.key]
  if (existing) return existing
  const created: CartRecord = { id: owner.id, version: 0, lines: [], couponCode: null }
  carts[owner.key] = created
  return created
}

/** Cupom ainda válido (existe e não expirou) ou `undefined`. */
export function activeCoupon(code: string | null): CouponFixture | undefined {
  if (!code) return undefined
  const coupon = COUPONS.find((item) => item.code === code)
  return coupon && Date.parse(coupon.expiresAt) > clock.now() ? coupon : undefined
}

function toItem(line: CartLine): CartItem | null {
  const nft = db().nfts[line.nftId]
  const edition = nft?.editions.find((item) => item.id === line.editionId)
  if (!nft || !edition) return null
  return {
    id: line.id,
    nftId: nft.id,
    editionId: edition.id,
    quantity: line.quantity,
    name: nft.name,
    tokenId: nft.tokenId,
    image: nft.images[0] ?? '',
    imageAlt: nft.imageAlt,
    editionLabel: edition.label,
    network: nft.network,
    unitPrice: nft.price,
    available: edition.available,
  }
}

export function viewCart(owner: CartOwner): Cart {
  const cart = cartFor(owner)
  const coupon = activeCoupon(cart.couponCode)
  return {
    id: cart.id,
    version: cart.version,
    items: cart.lines.map(toItem).filter((item): item is CartItem => item !== null),
    coupon: coupon ? { code: coupon.code, percent: coupon.percent } : null,
  }
}

function touch(cart: CartRecord): void {
  cart.version += 1
  commit()
}

function findOffer(nftId: string, editionId: string) {
  const nft = db().nfts[nftId]
  if (!nft) throw fail.nftNotFound()
  const edition = nft.editions.find((item) => item.id === editionId)
  if (!edition) throw fail.notFound('Edição não encontrada')
  return { nft, edition }
}

function assertQuantity(wanted: number, available: number): void {
  if (wanted > MAX_QUANTITY_PER_LINE) {
    throw fail.validation([
      { field: 'quantity', message: `A quantidade máxima é ${MAX_QUANTITY_PER_LINE}` },
    ])
  }
  if (wanted > available) throw fail.outOfStock(available)
}

export function addItem(owner: CartOwner, body: z.infer<typeof AddCartItemBodySchema>): Cart {
  const { nft, edition } = findOffer(body.nftId, body.editionId)
  const cart = cartFor(owner)
  const existing = cart.lines.find((line) => line.nftId === nft.id && line.editionId === edition.id)
  const wanted = (existing?.quantity ?? 0) + body.quantity
  assertQuantity(wanted, edition.available)

  if (existing) {
    existing.quantity = wanted
  } else {
    cart.lines.push({
      id: nextId('line'),
      nftId: nft.id,
      editionId: edition.id,
      quantity: wanted,
      priceAtAdd: nft.price,
    })
  }
  touch(cart)
  return viewCart(owner)
}

/** O item é procurado só no carrinho do dono: id de outro carrinho responde 404 (sem vazar). */
export function updateQuantity(owner: CartOwner, itemId: string, quantity: number): Cart {
  const cart = cartFor(owner)
  const line = cart.lines.find((item) => item.id === itemId)
  if (!line) throw fail.notFound('Item não encontrado no carrinho')
  const { edition } = findOffer(line.nftId, line.editionId)
  assertQuantity(quantity, edition.available)
  line.quantity = quantity
  touch(cart)
  return viewCart(owner)
}

export function removeItem(owner: CartOwner, itemId: string): Cart {
  const cart = cartFor(owner)
  if (!cart.lines.some((item) => item.id === itemId)) {
    throw fail.notFound('Item não encontrado no carrinho')
  }
  cart.lines = cart.lines.filter((item) => item.id !== itemId)
  touch(cart)
  return viewCart(owner)
}

export function applyCoupon(owner: CartOwner, rawCode: string): Cart {
  const code = rawCode.trim().toUpperCase()
  const coupon = COUPONS.find((item) => item.code === code)
  if (!coupon) {
    throw new DomainError(422, 'COUPON_INVALID', 'Cupom inválido', {
      errors: [{ field: 'code', message: 'Cupom inválido' }],
    })
  }
  if (!activeCoupon(code)) {
    throw new DomainError(422, 'COUPON_EXPIRED', 'Cupom expirado', {
      errors: [{ field: 'code', message: 'Este cupom expirou' }],
    })
  }
  const cart = cartFor(owner)
  cart.couponCode = coupon.code
  touch(cart)
  return viewCart(owner)
}

export function removeCoupon(owner: CartOwner): Cart {
  const cart = cartFor(owner)
  cart.couponCode = null
  touch(cart)
  return viewCart(owner)
}

/**
 * Junta o carrinho do visitante ao do usuário ao autenticar (enunciado §3).
 * Quantidades respeitam disponibilidade e limite; sem estoque, a linha é descartada.
 * Idempotente: sem carrinho de visitante, devolve o do usuário.
 */
export function mergeGuestCart(userId: string, guestId: string): Cart {
  const owner = userOwner(userId)
  const guest = db().carts[guestOwner(guestId).key]
  if (!guest) return viewCart(owner)

  const cart = cartFor(owner)
  for (const line of guest.lines) {
    const nft = db().nfts[line.nftId]
    const edition = nft?.editions.find((item) => item.id === line.editionId)
    if (!nft || !edition) continue
    const existing = cart.lines.find(
      (item) => item.nftId === line.nftId && item.editionId === line.editionId,
    )
    const quantity = Math.min(
      (existing?.quantity ?? 0) + line.quantity,
      MAX_QUANTITY_PER_LINE,
      edition.available,
    )
    if (quantity <= 0) continue
    if (existing) existing.quantity = quantity
    else cart.lines.push({ ...line, id: nextId('line'), quantity })
  }
  cart.couponCode ??= guest.couponCode
  // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
  delete db().carts[guestOwner(guestId).key]
  touch(cart)
  return viewCart(owner)
}
