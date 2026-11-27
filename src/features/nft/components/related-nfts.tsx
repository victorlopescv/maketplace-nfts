import { useQuery } from '@tanstack/react-query'

import type { Nft } from '@/contracts'
import { NftGrid, NftGridSkeleton } from '@/features/catalog'
import { ErrorState } from '@/shared/components/error-state'

import { relatedNftsQuery } from '../api'

const RELATED_COUNT = 5

/** "Mais desta coleção": os mais populares da mesma coleção, sem o NFT atual. */
export function RelatedNfts({ nft }: { nft: Nft }) {
  const query = useQuery(relatedNftsQuery(nft))
  const items = query.data?.items.filter((item) => item.id !== nft.id).slice(0, RELATED_COUNT) ?? []

  if (query.status === 'success' && items.length === 0) return null

  return (
    <section aria-labelledby="mais-colecao" className="flex flex-col gap-4">
      <h2 id="mais-colecao" className="text-lg font-bold">
        Mais desta coleção
      </h2>
      {query.status === 'pending' ? <NftGridSkeleton count={RELATED_COUNT} /> : null}
      {query.status === 'error' ? (
        <ErrorState
          error={query.error}
          onRetry={() => {
            void query.refetch()
          }}
        />
      ) : null}
      {query.status === 'success' ? <NftGrid items={items} /> : null}
    </section>
  )
}
