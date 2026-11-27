import type { NftSort, NftView } from '@/contracts'

export const CATALOG_PAGE_SIZE = 12
export const FEATURED_COUNT = 3

export const VIEW_LABELS: Record<NftView, string> = {
  all: 'Todos os NFTs',
  new: 'Novos lançamentos',
  trending: 'Em alta',
}

export const SORT_LABELS: Record<NftSort, string> = {
  recent: 'Listados recentemente',
  popular: 'Mais populares',
  price_asc: 'Menor preço',
  price_desc: 'Maior preço',
  name: 'Nome (A–Z)',
}

/** Hero estático: a rota o pré-carrega (LCP) e o componente o renderiza com os mesmos `sizes`. */
export const HERO_IMAGE = {
  slug: 'emerald-ape',
  alt: 'Macaco de óculos escuros e jaqueta verde, arte digital da Kurio',
  sizes: '(min-width: 1024px) 440px, 8rem',
} as const

export const NETWORK_LABELS = {
  ethereum: 'Ethereum',
  polygon: 'Polygon',
  solana: 'Solana',
} as const
