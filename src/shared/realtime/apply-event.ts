import type { QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import type {
  Cart,
  Nft,
  NftPage,
  NftUpdatedEvent,
  Order,
  OrderUpdatedEvent,
  RealtimeEvent,
} from '@/contracts'

/**
 * Chaves de cache usadas aqui (as mesmas das features; `shared` não importa `features`):
 * `['nfts', ...]` catálogo, `['cart', ...]` carrinho, `['quote', ...]` cotação e
 * `['me', userId, 'orders', id]` pedidos.
 */
const NFTS = ['nfts'] as const
const CART = ['cart'] as const
const QUOTE = ['quote'] as const

function mergeNft(nft: Nft, event: NftUpdatedEvent): Nft {
  return {
    ...nft,
    price: event.data.price,
    version: event.version,
    editions: nft.editions.map((edition) => ({
      ...edition,
      available:
        event.data.editions.find((item) => item.id === edition.id)?.available ?? edition.available,
    })),
  }
}

function previousNft(queryClient: QueryClient, nftId: string): Nft | undefined {
  const detail = queryClient.getQueryData<Nft>(['nfts', 'detail', nftId])
  if (detail) return detail
  for (const [, page] of queryClient.getQueriesData<NftPage>({ queryKey: ['nfts', 'list'] })) {
    const found = page?.items.find((item) => item.id === nftId)
    if (found) return found
  }
  return undefined
}

type Known = { name: string; price: string }

/** Nome e preço de antes do evento: do catálogo em cache ou, na tela do carrinho, do próprio item. */
function knownBefore(queryClient: QueryClient, nftId: string): Known | undefined {
  const nft = previousNft(queryClient, nftId)
  if (nft) return { name: nft.name, price: nft.price }
  for (const [, cart] of queryClient.getQueriesData<Cart>({ queryKey: CART })) {
    const item = cart?.items.find((entry) => entry.nftId === nftId)
    if (item) return { name: item.name, price: item.unitPrice }
  }
  return undefined
}

function isInCart(queryClient: QueryClient, nftId: string): boolean {
  return queryClient
    .getQueriesData<Cart>({ queryKey: CART })
    .some(([, cart]) => cart?.items.some((item) => item.nftId === nftId) ?? false)
}

/** `nft.updated`: preço e disponibilidade no catálogo, detalhe e carrinho (só se a versão é maior). */
function applyNftUpdated(queryClient: QueryClient, event: NftUpdatedEvent): void {
  const nftId = event.resource.id
  const before = knownBefore(queryClient, nftId)
  const inCart = isInCart(queryClient, nftId)

  queryClient.setQueryData<Nft>(['nfts', 'detail', nftId], (current) =>
    current && event.version > current.version ? mergeNft(current, event) : current,
  )
  const updatePage = (page: NftPage | undefined): NftPage | undefined =>
    page && {
      ...page,
      items: page.items.map((item) =>
        item.id === nftId && event.version > item.version ? mergeNft(item, event) : item,
      ),
    }
  queryClient.setQueriesData<NftPage>({ queryKey: ['nfts', 'list'] }, updatePage)
  queryClient.setQueriesData<NftPage>({ queryKey: ['nfts', 'featured'] }, updatePage)

  // O carrinho e a cotação são do servidor: refaz (resumo e avisos de checkout atualizam).
  void queryClient.invalidateQueries({ queryKey: CART })
  void queryClient.invalidateQueries({ queryKey: QUOTE })

  // Aviso acessível (sonner tem aria-live) quando o NFT importa para quem está na tela.
  if (before && (inCart || queryClient.getQueryData(['nfts', 'detail', nftId]))) {
    if (before.price !== event.data.price) {
      toast.info(`Preço de ${before.name} mudou para ${event.data.price} ETH.`)
    } else {
      toast.info(`A disponibilidade de ${before.name} mudou.`)
    }
  }
}

/** `order.updated`: estado do pedido (confirmado/recusado); terminal refaz o snapshot pela REST. */
function applyOrderUpdated(
  queryClient: QueryClient,
  event: OrderUpdatedEvent,
  userId: string | null,
): void {
  if (userId === null) return
  const key = ['me', userId, 'orders', event.resource.id] as const
  queryClient.setQueryData<Order>(key, (current) =>
    current && event.version > current.version
      ? {
          ...current,
          version: event.version,
          status: event.data.status,
          txHash: event.data.txHash,
          rejectionReason: event.data.rejectionReason,
        }
      : current,
  )
  if (event.data.status !== 'pending') {
    void queryClient.invalidateQueries({ queryKey: key })
    void queryClient.invalidateQueries({ queryKey: CART })
    void queryClient.invalidateQueries({ queryKey: QUOTE })
    void queryClient.invalidateQueries({ queryKey: NFTS })
  }
}

export function applyEvent(
  queryClient: QueryClient,
  event: RealtimeEvent,
  userId: string | null,
): void {
  if (event.type === 'nft.updated') applyNftUpdated(queryClient, event)
  else applyOrderUpdated(queryClient, event, userId)
}

/**
 * Depois de reconectar: reconcilia os recursos ativos com a REST (o socket pode ter perdido
 * eventos enquanto estava fora).
 */
export function reconcileAfterReconnect(queryClient: QueryClient, userId: string | null): void {
  void queryClient.invalidateQueries({ queryKey: NFTS })
  void queryClient.invalidateQueries({ queryKey: CART })
  void queryClient.invalidateQueries({ queryKey: QUOTE })
  if (userId !== null) void queryClient.invalidateQueries({ queryKey: ['me', userId, 'orders'] })
}
