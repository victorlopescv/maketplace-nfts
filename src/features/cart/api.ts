import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  CartSchema,
  QuoteSchema,
  type AddCartItemBody,
  type Cart,
  type Network,
  type Quote,
} from '@/contracts'
import { http } from '@/shared/api/http'
import { parse } from '@/shared/api/parse'
import { guestCart } from '@/shared/session/guest-cart'
import { useSession } from '@/shared/session/use-session'

/** Dono do carrinho na chave: o usuário logado ou o visitante (dados nunca se misturam). */
export function cartOwnerKey(userId: string | null): string {
  return userId ? `user:${userId}` : 'guest'
}

export const cartKeys = {
  all: ['cart'] as const,
  owner: (ownerKey: string) => [...cartKeys.all, ownerKey] as const,
}

export const quoteKeys = {
  all: ['quote'] as const,
  /** A versão do carrinho entra na chave: mudou o carrinho, é outra cotação. */
  one: (ownerKey: string, network: Network, cartVersion: number) =>
    [...quoteKeys.all, ownerKey, network, cartVersion] as const,
}

function useOwnerKey(): string {
  const session = useSession()
  return cartOwnerKey(session?.userId ?? null)
}

async function getCart(signal: AbortSignal): Promise<Cart> {
  const { data } = await http.get<unknown>('/cart', { signal })
  return parse(CartSchema, data)
}

/** O servidor é a fonte do carrinho: `staleTime: 0`. */
export const cartQuery = (ownerKey: string) =>
  queryOptions({
    queryKey: cartKeys.owner(ownerKey),
    queryFn: ({ signal }) => getCart(signal),
    staleTime: 0,
  })

export function useCart() {
  return useQuery(cartQuery(useOwnerKey()))
}

/** Total de unidades no carrinho (selo do header). */
export function useCartCount(): number {
  const { data } = useCart()
  return data?.items.reduce((total, item) => total + item.quantity, 0) ?? 0
}

/**
 * Mutation do carrinho: a API devolve o carrinho inteiro e ele vira o cache (o selo do
 * header e a tela atualizam juntos). Erros chegam como `ApiError` (ex.: `OUT_OF_STOCK`).
 */
function useCartMutation<Variables>(request: (variables: Variables) => Promise<unknown>) {
  const queryClient = useQueryClient()
  const ownerKey = useOwnerKey()
  return useMutation({
    mutationFn: async (variables: Variables): Promise<Cart> =>
      parse(CartSchema, await request(variables)),
    onSuccess: (cart) => {
      queryClient.setQueryData(cartKeys.owner(ownerKey), cart)
    },
  })
}

export function useAddToCart() {
  return useCartMutation(
    async (body: AddCartItemBody) => (await http.post<unknown>('/cart/items', body)).data,
  )
}

export function useUpdateQuantity() {
  return useCartMutation(
    async ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      (await http.patch<unknown>(`/cart/items/${encodeURIComponent(itemId)}`, { quantity })).data,
  )
}

export function useRemoveItem() {
  return useCartMutation(
    async (itemId: string) =>
      (await http.delete<unknown>(`/cart/items/${encodeURIComponent(itemId)}`)).data,
  )
}

export function useApplyCoupon() {
  return useCartMutation(
    async (code: string) => (await http.put<unknown>('/cart/coupon', { code })).data,
  )
}

export function useRemoveCoupon() {
  return useCartMutation(async () => (await http.delete<unknown>('/cart/coupon')).data)
}

/**
 * Junta o carrinho do visitante ao do usuário recém-autenticado e esquece o id do visitante.
 * Idempotente no servidor; sem carrinho de visitante, não faz nada.
 */
export async function mergeGuestCart(): Promise<void> {
  const guestCartId = guestCart.peekId()
  if (!guestCartId) return
  await http.post('/cart/merge', { guestCartId })
  guestCart.clear()
}

async function postQuote(network: Network, signal: AbortSignal): Promise<Quote> {
  const { data } = await http.post<unknown>('/quotes', { network }, { signal })
  return parse(QuoteSchema, data)
}

/** Cotação (subtotal, desconto, taxa de rede, total): a API é a referência dos valores. */
export function useCartQuote(network: Network = 'ethereum') {
  const ownerKey = useOwnerKey()
  const cart = useCart()
  const version = cart.data?.version ?? 0
  const hasItems = (cart.data?.items.length ?? 0) > 0
  return useQuery({
    queryKey: quoteKeys.one(ownerKey, network, version),
    queryFn: ({ signal }) => postQuote(network, signal),
    enabled: hasItems,
    staleTime: 0,
  })
}
