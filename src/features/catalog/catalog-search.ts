import { z } from 'zod'

import { EthAmount, Network, NftSortSchema, NftViewSchema, type NftListQuery } from '@/contracts'

import { CATALOG_PAGE_SIZE } from './constants'

/** Lista na URL: aceita `?collection=a` (texto solto) e `?collection=["a","b"]` (JSON do Router). */
const stringList = z.union([z.array(z.string()), z.string().transform((value) => [value])])

/** O Router converte "1.5" em número ao ler a URL: volta para string antes de validar. */
const ethParam = z.coerce.string().pipe(EthAmount)

/**
 * Estado do catálogo na URL (busca, filtros, aba, ordenação e página). Valor inválido não
 * quebra: cai no padrão (`.catch`). Os padrões saem da URL (`stripSearchParams`).
 */
export const catalogSearchSchema = z.object({
  q: z.coerce
    .string()
    .trim()
    .max(80)
    .transform((value) => value || undefined)
    .optional()
    .catch(undefined),
  collection: stringList.optional().catch(undefined),
  network: z.array(Network).optional().catch(undefined),
  min: ethParam.optional().catch(undefined),
  max: ethParam.optional().catch(undefined),
  // `.default().catch()`: opcional na entrada (links sem search) e valor inválido cai no padrão.
  view: NftViewSchema.default('all').catch('all'),
  sort: NftSortSchema.default('recent').catch('recent'),
  page: z.coerce.number().int().positive().default(1).catch(1),
})

export type CatalogSearch = z.infer<typeof catalogSearchSchema>

export const CATALOG_DEFAULTS = { view: 'all', sort: 'recent', page: 1 } as const

/** Mudança parcial da busca; `undefined` remove o campo da URL. */
export type CatalogPatch = { [K in keyof CatalogSearch]?: CatalogSearch[K] | undefined }

/** Há algum filtro ou busca ativos (para "Limpar filtros" e o estado vazio)? */
export function hasActiveFilters(search: CatalogSearch): boolean {
  return (
    search.q !== undefined ||
    (search.collection?.length ?? 0) > 0 ||
    (search.network?.length ?? 0) > 0 ||
    search.min !== undefined ||
    search.max !== undefined
  )
}

/** Parâmetros da API a partir da URL. Fonte única: a mesma chave de cache e o mesmo request. */
export function toApiQuery(search: CatalogSearch): NftListQuery {
  return {
    ...(search.q ? { q: search.q } : {}),
    ...(search.collection?.length ? { collection: search.collection } : {}),
    ...(search.network?.length ? { network: search.network } : {}),
    ...(search.min ? { priceMin: search.min } : {}),
    ...(search.max ? { priceMax: search.max } : {}),
    view: search.view,
    sort: search.sort,
    page: search.page,
    pageSize: CATALOG_PAGE_SIZE,
  }
}
