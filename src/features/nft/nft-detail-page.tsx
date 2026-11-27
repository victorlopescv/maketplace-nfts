import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'

import { ErrorState } from '@/shared/components/error-state'
import { NotFoundState } from '@/shared/components/not-found-state'
import { PageContainer } from '@/shared/components/page-container'
import { isApiError } from '@/shared/api/api-error'

import { nftDetailQuery } from './api'
import { NftDetailSkeleton } from './components/nft-detail-skeleton'
import { NftGallery } from './components/nft-gallery'
import { NftSummary } from './components/nft-summary'
import { PurchasePanel } from './components/purchase-panel'
import { RelatedNfts } from './components/related-nfts'

/** Detalhe do NFT: galeria, informações, edição, quantidade, compra e relacionados. */
export function NftDetailPage({ nftId }: { nftId: string }) {
  const query = useQuery(nftDetailQuery(nftId))

  if (query.status === 'pending') return <NftDetailSkeleton />
  if (query.status === 'error') {
    if (isApiError(query.error) && query.error.code === 'NFT_NOT_FOUND') {
      return (
        <NotFoundState title="NFT não encontrado" text="Este NFT não existe ou foi removido." />
      )
    }
    return (
      <PageContainer className="py-10">
        <ErrorState
          error={query.error}
          onRetry={() => {
            void query.refetch()
          }}
        />
      </PageContainer>
    )
  }

  const nft = query.data
  return (
    <PageContainer className="flex flex-col gap-10 py-6 lg:py-10">
      <nav aria-label="Você está em">
        <ol className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <li>
            <Link to="/" className="hover:text-orange">
              Início
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/" hash="catalogo" className="hover:text-orange">
              Mercado
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">
            {nft.name}
          </li>
        </ol>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
        <NftGallery images={nft.images} alt={nft.imageAlt} />
        <div className="flex flex-col gap-6">
          <NftSummary nft={nft} />
          <PurchasePanel key={nft.id} nft={nft} />
        </div>
      </div>

      <RelatedNfts nft={nft} />
    </PageContainer>
  )
}
