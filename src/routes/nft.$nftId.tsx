import { createFileRoute, notFound } from '@tanstack/react-router'

import { NftDetailPage, NftDetailSkeleton, nftDetailQuery } from '@/features/nft'
import { isApiError } from '@/shared/api/api-error'
import { NotFoundState } from '@/shared/components/not-found-state'
import { pageHead } from '@/shared/lib/seo'

export const Route = createFileRoute('/nft/$nftId')({
  // Acesso direto: o loader garante o dado no cache (skeleton enquanto espera; 404 se não existe).
  loader: async ({ context, params }) => {
    try {
      return await context.queryClient.query(nftDetailQuery(params.nftId))
    } catch (error) {
      if (isApiError(error) && error.code === 'NFT_NOT_FOUND') throw notFound()
      throw error
    }
  },
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({ title: loaderData.name, description: loaderData.description })
      : pageHead({ title: 'NFT', noindex: true }),
  pendingMs: 0,
  pendingComponent: NftDetailSkeleton,
  notFoundComponent: () => (
    <NotFoundState title="NFT não encontrado" text="Este NFT não existe ou foi removido." />
  ),
  component: function NftRoute() {
    const { nftId } = Route.useParams()
    return <NftDetailPage nftId={nftId} />
  },
})
