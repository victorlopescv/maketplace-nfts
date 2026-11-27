import { queryOptions } from '@tanstack/react-query'

import { NftSchema, type Nft } from '@/contracts'
import { nftListQuery } from '@/features/catalog'
import { http } from '@/shared/api/http'
import { parse } from '@/shared/api/parse'

/** Mesmo prefixo `['nfts']` do catálogo: invalidar `nfts` atinge lista e detalhe. */
export const nftDetailKeys = {
  detail: (nftId: string) => ['nfts', 'detail', nftId] as const,
}

async function getNft(nftId: string, signal: AbortSignal): Promise<Nft> {
  const { data } = await http.get<unknown>(`/nfts/${encodeURIComponent(nftId)}`, { signal })
  return parse(NftSchema, data)
}

export const nftDetailQuery = (nftId: string) =>
  queryOptions({
    queryKey: nftDetailKeys.detail(nftId),
    queryFn: ({ signal }) => getNft(nftId, signal),
    staleTime: 30_000,
  })

/** "Mais desta coleção": reaproveita a consulta do catálogo (mesma chave e cache). */
export const relatedNftsQuery = (nft: Nft) =>
  nftListQuery({ collection: [nft.collection.id], view: 'all', sort: 'popular', page: 1 })
