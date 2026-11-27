import { z } from 'zod'

import { EthAmount, Id, IsoDate, Network, pageOf } from './common'

export const CollectionRefSchema = z.object({ id: Id, name: z.string() })

/** Edição: "1/1", "1/10", "1/100". `available` muda por compra e por evento. */
export const EditionSchema = z.object({
  id: Id,
  label: z.string(),
  supply: z.int().positive(),
  available: z.int().nonnegative(),
})
export type Edition = z.infer<typeof EditionSchema>

export const NftSchema = z.object({
  id: Id,
  tokenId: z.string(),
  name: z.string(),
  description: z.string(),
  collection: CollectionRefSchema,
  network: Network,
  price: EthAmount,
  /** Slugs de imagem; a URL é montada no cliente (`/images/nfts/<slug>-<400|800>.webp`). */
  images: z.array(z.string()).min(1),
  imageAlt: z.string(),
  featured: z.boolean(),
  attributes: z.array(z.string()),
  rating: z.object({ average: z.number().min(0).max(5), count: z.int().nonnegative() }),
  editions: z.array(EditionSchema).min(1),
  listedAt: IsoDate,
  /** Incrementa a cada mudança de preço ou disponibilidade (eventos e reconciliação). */
  version: z.int().nonnegative(),
})
export type Nft = z.infer<typeof NftSchema>

export const NFT_SORTS = ['recent', 'popular', 'price_asc', 'price_desc', 'name'] as const
export const NftSortSchema = z.enum(NFT_SORTS)
export type NftSort = z.infer<typeof NftSortSchema>

/** Abas do catálogo: todos, novos lançamentos, em alta. */
export const NFT_VIEWS = ['all', 'new', 'trending'] as const
export const NftViewSchema = z.enum(NFT_VIEWS)
export type NftView = z.infer<typeof NftViewSchema>

export const NFT_DEFAULT_PAGE_SIZE = 12
export const NFT_MAX_PAGE_SIZE = 48

/** Parâmetros de `GET /nfts` (já tipados; o cliente serializa, o mock faz o parse). */
export const NftListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  collection: z.array(Id).max(20).optional(),
  network: z.array(Network).max(3).optional(),
  priceMin: EthAmount.optional(),
  priceMax: EthAmount.optional(),
  featured: z.boolean().optional(),
  view: NftViewSchema.default('all'),
  sort: NftSortSchema.default('recent'),
  page: z.int().positive().default(1),
  pageSize: z.int().min(1).max(NFT_MAX_PAGE_SIZE).default(NFT_DEFAULT_PAGE_SIZE),
})
export type NftListQuery = z.input<typeof NftListQuerySchema>

export const NftPageSchema = pageOf(NftSchema).extend({
  facets: z.object({
    collections: z.array(z.object({ id: Id, name: z.string(), count: z.int().nonnegative() })),
    networks: z.array(z.object({ id: Network, count: z.int().nonnegative() })),
  }),
  /** Faixa de preço do catálogo inteiro (limites do slider). */
  priceRange: z.object({ min: EthAmount, max: EthAmount }),
})
export type NftPage = z.infer<typeof NftPageSchema>
