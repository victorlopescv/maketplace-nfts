import { useQuery } from '@tanstack/react-query'

import { ErrorState } from '@/shared/components/error-state'

import { featuredQuery } from '../api'
import { FEATURED_COUNT } from '../constants'
import { NftGrid, NftGridSkeleton } from './nft-grid'

/** "NFT em destaque": os NFTs marcados como `featured` pela API (4 estados: loading, erro, vazio, dados). */
export function FeaturedNfts() {
  const query = useQuery(featuredQuery())

  return (
    <section aria-labelledby="destaques-titulo" className="flex flex-col gap-4">
      <div>
        <h2 id="destaques-titulo" className="text-lg font-bold text-orange uppercase">
          NFT em destaque
        </h2>
        <p className="text-muted-foreground">Oferta limitada</p>
      </div>
      {query.status === 'pending' ? <NftGridSkeleton count={FEATURED_COUNT} /> : null}
      {query.status === 'error' ? (
        <ErrorState
          error={query.error}
          onRetry={() => {
            void query.refetch()
          }}
        />
      ) : null}
      {query.status === 'success' && query.data.items.length > 0 ? (
        <NftGrid items={query.data.items} />
      ) : null}
    </section>
  )
}
