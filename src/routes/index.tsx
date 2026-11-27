import { createFileRoute, stripSearchParams } from '@tanstack/react-router'

import {
  CATALOG_DEFAULTS,
  CatalogPage,
  HERO_IMAGE,
  catalogSearchSchema,
  nftListQuery,
} from '@/features/catalog'
import { pageHead } from '@/shared/lib/seo'

const HERO_BASE = `/images/nfts/${HERO_IMAGE.slug}`

export const Route = createFileRoute('/')({
  // Busca, filtros, aba, ordenação e página vivem na URL; os padrões saem dela.
  validateSearch: catalogSearchSchema,
  search: { middlewares: [stripSearchParams(CATALOG_DEFAULTS)] },
  loaderDeps: ({ search }) => search,
  // Prefetch sem bloquear: a página abre com skeleton e a consulta já está em andamento.
  loader: ({ context, deps }) => {
    // `query()` aquece o cache; o erro é tratado pela própria tela (retry), então aqui se ignora.
    void context.queryClient.query(nftListQuery(deps)).catch(() => undefined)
  },
  head: () => ({
    ...pageHead(),
    // A imagem do hero é o LCP: baixa já, antes do JS.
    links: [
      {
        rel: 'preload',
        as: 'image',
        href: `${HERO_BASE}-400.webp`,
        imageSrcSet: `${HERO_BASE}-400.webp 400w, ${HERO_BASE}-800.webp 800w`,
        imageSizes: HERO_IMAGE.sizes,
        fetchPriority: 'high',
      },
    ],
  }),
  component: CatalogPage,
})
