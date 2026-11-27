import { HttpResponse, http } from 'msw'

import {
  AddCartItemBodySchema,
  CouponBodySchema,
  MergeCartBodySchema,
  UpdateCartItemBodySchema,
} from '@/contracts'

import * as cart from '../services/cart-service'
import { parseBody, param, requireSession, resolveCartOwner } from './guard'
import { API, route } from './route'

export const cartHandlers = [
  http.get(
    `${API}/cart`,
    route(({ request }) => HttpResponse.json(cart.viewCart(resolveCartOwner(request)))),
  ),
  http.post(
    `${API}/cart/items`,
    route(async ({ request }) => {
      const owner = resolveCartOwner(request)
      const body = await parseBody(request, AddCartItemBodySchema)
      return HttpResponse.json(cart.addItem(owner, body), { status: 201 })
    }),
  ),
  http.patch(
    `${API}/cart/items/:itemId`,
    route(async ({ request, params }) => {
      const owner = resolveCartOwner(request)
      const body = await parseBody(request, UpdateCartItemBodySchema)
      return HttpResponse.json(cart.updateQuantity(owner, param(params, 'itemId'), body.quantity))
    }),
  ),
  http.delete(
    `${API}/cart/items/:itemId`,
    route(({ request, params }) => {
      const owner = resolveCartOwner(request)
      return HttpResponse.json(cart.removeItem(owner, param(params, 'itemId')))
    }),
  ),
  http.put(
    `${API}/cart/coupon`,
    route(async ({ request }) => {
      const owner = resolveCartOwner(request)
      const body = await parseBody(request, CouponBodySchema)
      return HttpResponse.json(cart.applyCoupon(owner, body.code))
    }),
  ),
  http.delete(
    `${API}/cart/coupon`,
    route(({ request }) => HttpResponse.json(cart.removeCoupon(resolveCartOwner(request)))),
  ),
  http.post(
    `${API}/cart/merge`,
    route(async ({ request }) => {
      const { user } = requireSession(request)
      const body = await parseBody(request, MergeCartBodySchema)
      return HttpResponse.json(cart.mergeGuestCart(user.id, body.guestCartId))
    }),
  ),
]
