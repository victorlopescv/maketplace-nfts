import type { z } from 'zod'

import type { Nft, NftListQuerySchema, NftPage } from '@/contracts'
import { compareEth, toWei } from '@/shared/lib/eth'

import { fail } from '../core/errors'
import { db } from '../db/database'
import { COLLECTIONS } from '../fixtures/nfts'

type Query = z.infer<typeof NftListQuerySchema>
type Facet = 'collection' | 'network'

function matches(nft: Nft, query: Query, skip?: Facet): boolean {
  const term = query.q?.toLowerCase()
  if (term) {
    const haystack = `${nft.name} ${nft.tokenId} ${nft.collection.name}`.toLowerCase()
    if (!haystack.includes(term)) return false
  }
  if (
    skip !== 'collection' &&
    query.collection?.length &&
    !query.collection.includes(nft.collection.id)
  ) {
    return false
  }
  if (skip !== 'network' && query.network?.length && !query.network.includes(nft.network))
    return false
  if (query.priceMin !== undefined && toWei(nft.price) < toWei(query.priceMin)) return false
  if (query.priceMax !== undefined && toWei(nft.price) > toWei(query.priceMax)) return false
  if (query.featured !== undefined && nft.featured !== query.featured) return false
  return true
}

const COMPARATORS: Record<Query['sort'], (a: Nft, b: Nft) => number> = {
  recent: (a, b) => b.listedAt.localeCompare(a.listedAt),
  popular: (a, b) => b.rating.count - a.rating.count,
  price_asc: (a, b) => compareEth(a.price, b.price),
  price_desc: (a, b) => compareEth(b.price, a.price),
  name: (a, b) => a.name.localeCompare(b.name, 'pt-BR'),
}

function priceRange(all: Nft[]): { min: string; max: string } {
  const first = all[0]
  if (!first) return { min: '0', max: '0' }
  let min = first.price
  let max = first.price
  for (const nft of all) {
    if (compareEth(nft.price, min) < 0) min = nft.price
    if (compareEth(nft.price, max) > 0) max = nft.price
  }
  return { min, max }
}

const NEW_VIEW_SIZE = 8
const TRENDING_VIEW_SIZE = 12

/** Abas do layout: "Novos lançamentos" (mais recentes) e "Em alta" (mais avaliados). */
function viewPool(everything: Nft[], view: Query['view']): Nft[] {
  if (view === 'all') return everything
  const compare = view === 'new' ? COMPARATORS.recent : COMPARATORS.popular
  const size = view === 'new' ? NEW_VIEW_SIZE : TRENDING_VIEW_SIZE
  return [...everything].sort((a, b) => compare(a, b) || a.id.localeCompare(b.id)).slice(0, size)
}

/** `GET /nfts`: aba, busca, filtros combináveis, ordenação, paginação e facets. */
export function listNfts(query: Query): NftPage {
  const everything = Object.values(db().nfts)
  const all = viewPool(everything, query.view)
  const compare = COMPARATORS[query.sort]
  const sorted = all
    .filter((nft) => matches(nft, query))
    .sort((a, b) => compare(a, b) || a.id.localeCompare(b.id))

  const total = sorted.length
  const totalPages = Math.ceil(total / query.pageSize)
  const start = (query.page - 1) * query.pageSize

  // Cada facet conta ignorando o próprio filtro (o usuário vê o que ganharia ao marcar).
  const forCollections = all.filter((nft) => matches(nft, query, 'collection'))
  const forNetworks = all.filter((nft) => matches(nft, query, 'network'))

  return {
    items: sorted.slice(start, start + query.pageSize),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages,
    facets: {
      collections: COLLECTIONS.map((collection) => ({
        id: collection.id,
        name: collection.name,
        count: forCollections.filter((nft) => nft.collection.id === collection.id).length,
      })),
      networks: (['ethereum', 'polygon', 'solana'] as const).map((network) => ({
        id: network,
        count: forNetworks.filter((nft) => nft.network === network).length,
      })),
    },
    priceRange: priceRange(everything),
  }
}

export function getNft(id: string): Nft {
  const nft = db().nfts[id]
  if (!nft) throw fail.nftNotFound()
  return nft
}
