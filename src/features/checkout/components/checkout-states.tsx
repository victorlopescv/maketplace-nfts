import { Link } from '@tanstack/react-router'

import { Button } from '@/components/ui/button'
import { EmptyState } from '@/shared/components/empty-state'
import { ErrorState } from '@/shared/components/error-state'
import { PageContainer } from '@/shared/components/page-container'
import { Skeleton } from '@/shared/components/skeleton'

/** Carregando: duas colunas com as mesmas dimensões da tela pronta (sem salto de layout). */
export function CheckoutLoading() {
  return (
    <PageContainer
      className="grid gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_26rem] lg:py-10"
      aria-busy="true"
      aria-label="Carregando pagamento"
    >
      <Skeleton className="h-96 w-full rounded-2xl" />
      <Skeleton className="h-96 w-full rounded-2xl" />
    </PageContainer>
  )
}

export function CheckoutFailed({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <PageContainer className="py-10">
      <ErrorState error={error} onRetry={onRetry} />
    </PageContainer>
  )
}

export function CheckoutEmpty() {
  return (
    <PageContainer className="py-10">
      <EmptyState
        title="Seu carrinho está vazio"
        description="Adicione NFTs ao carrinho para finalizar uma compra."
        action={
          <Button asChild>
            <Link to="/">Explorar NFTs</Link>
          </Button>
        }
      />
    </PageContainer>
  )
}
