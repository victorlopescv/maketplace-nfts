import { useQuery } from '@tanstack/react-query'

import { PageContainer } from '@/shared/components/page-container'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { EmptyState } from '@/shared/components/empty-state'
import { ErrorState } from '@/shared/components/error-state'

import { nftListQuery } from './api'
import { hasActiveFilters } from './catalog-search'
import { CatalogFilters } from './components/catalog-filters'
import { CatalogPagination } from './components/catalog-pagination'
import { CatalogSearchBar } from './components/catalog-search-bar'
import { CatalogToolbar } from './components/catalog-toolbar'
import { FeaturedNfts } from './components/featured-nfts'
import { HomeHero } from './components/home-hero'
import { JournalSection } from './components/journal-section'
import { NftGrid, NftGridSkeleton } from './components/nft-grid'
import { PromoBanners } from './components/promo-banners'
import { CATALOG_PAGE_SIZE } from './constants'
import { useCatalogSearch } from './hooks/use-catalog-search'

/**
 * Início: hero, catálogo (busca, filtros, abas, ordenação e paginação na URL) com o destaque sob
 * os filtros, e as chamadas e o diário abaixo do catálogo.
 */
export function CatalogPage() {
  const { search, update } = useCatalogSearch()
  const query = useQuery(nftListQuery(search))
  const data = query.data
  const refetching = query.isFetching && query.status !== 'pending'

  const filters = (
    <CatalogFilters data={data} failed={query.status === 'error'} search={search} update={update} />
  )

  let statusText = 'Carregando NFTs…'
  if (query.status === 'error') statusText = 'Não foi possível carregar os NFTs.'
  else if (data)
    statusText = `${data.total.toString()} ${data.total === 1 ? 'NFT encontrado' : 'NFTs encontrados'}`

  return (
    <>
      <CatalogSearchBar search={search} update={update} mobileFilters={filters} />
      <HomeHero />
      <PageContainer className="flex flex-col gap-16 pb-16 lg:gap-24 lg:pb-24">
        <section id="catalogo" aria-labelledby="catalogo-titulo" className="scroll-mt-20">
          <h2 id="catalogo-titulo" className="sr-only">
            Catálogo de NFTs
          </h2>
          <div className="grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
            <aside
              aria-label="Filtros do catálogo"
              className="hidden lg:col-start-1 lg:row-start-1 lg:block"
            >
              {filters}
            </aside>

            <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <CatalogToolbar search={search} update={update} statusText={statusText} />

              {/* Atualização em segundo plano (§4): barra fina; o conteúdo anterior continua visível. */}
              <div
                aria-hidden="true"
                className={cn(
                  'h-0.5 rounded-full bg-orange transition-opacity',
                  refetching ? 'animate-pulse opacity-100' : 'opacity-0',
                )}
              />

              <div aria-busy={query.isFetching}>
                {query.status === 'pending' ? (
                  <NftGridSkeleton count={CATALOG_PAGE_SIZE} columns="three" />
                ) : null}
                {query.status === 'error' ? (
                  <ErrorState
                    error={query.error}
                    onRetry={() => {
                      void query.refetch()
                    }}
                  />
                ) : null}
                {query.status === 'success' && data ? (
                  data.items.length === 0 ? (
                    <EmptyState
                      title="Nenhum NFT encontrado"
                      description="Tente outra busca ou remova alguns filtros."
                      action={
                        hasActiveFilters(search) ? (
                          <Button
                            variant="outline"
                            onClick={() => {
                              update({
                                q: undefined,
                                collection: undefined,
                                network: undefined,
                                min: undefined,
                                max: undefined,
                              })
                            }}
                          >
                            Limpar filtros
                          </Button>
                        ) : undefined
                      }
                    />
                  ) : (
                    <NftGrid items={data.items} columns="three" />
                  )
                ) : null}
              </div>

              {data ? <CatalogPagination page={data.page} totalPages={data.totalPages} /> : null}
            </div>

            {/* Mobile: depois da lista. Desktop: coluna dos filtros, logo abaixo deles. */}
            <div className="lg:col-start-1 lg:row-start-2 lg:self-start">
              <FeaturedNfts />
            </div>
          </div>
        </section>

        <PromoBanners />
        <JournalSection />
      </PageContainer>
    </>
  )
}
