import { PageContainer } from '@/shared/components/page-container'
import { Skeleton } from '@/shared/components/skeleton'

/** Mesma estrutura e dimensões do detalhe pronto (imagem quadrada + coluna de texto): sem CLS. */
export function NftDetailSkeleton() {
  return (
    <PageContainer className="py-6 lg:py-10" aria-busy="true" aria-label="Carregando NFT">
      <Skeleton className="mb-6 h-5 w-48" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
        <Skeleton className="aspect-square w-full rounded-2xl" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-11 w-2/3" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
    </PageContainer>
  )
}
