import { keepPreviousData, queryOptions } from '@tanstack/react-query'

import { NftPageSchema, type NftListQuery, type NftPage } from '@/contracts'
import { http } from '@/shared/api/http'
import { parse } from '@/shared/api/parse'

import type { CatalogSearch } from './catalog-search'
import { toApiQuery } from './catalog-search'
import { FEATURED_COUNT } from './constants'

export const nftKeys = {
  all: ['nfts'] as const,
  list: (query: NftListQuery) => [...nftKeys.all, 'list', query] as const,
  featured: () => [...nftKeys.all, 'featured'] as const,
}

async function getNfts(query: NftListQuery, signal: AbortSignal): Promise<NftPage> {
  const { data } = await http.get<unknown>('/nfts', { params: query, signal })
  return parse(NftPageSchema, data)
}

/**
 * Lista do catálogo. A chave são os parâmetros da API: trocar filtro ou página cria outra
 * consulta, o `signal` cancela a anterior e `keepPreviousData` evita piscar a grade.
 */
export const nftListQuery = (search: CatalogSearch) => {
  const query = toApiQuery(search)
  return queryOptions({
    queryKey: nftKeys.list(query),
    queryFn: ({ signal }) => getNfts(query, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

/** Destaques da home (`featured=true`). */
export const featuredQuery = () =>
  queryOptions({
    queryKey: nftKeys.featured(),
    queryFn: ({ signal }) =>
      getNfts({ featured: true, sort: 'popular', pageSize: FEATURED_COUNT }, signal),
    staleTime: 30_000,
  })
