import { Link } from '@tanstack/react-router'
import { Loader2, TriangleAlert } from 'lucide-react'
import { useEffect } from 'react'

import { Button } from '@/components/ui/button'
import { isApiError } from '@/shared/api/api-error'
import { ErrorState } from '@/shared/components/error-state'
import { NotFoundState } from '@/shared/components/not-found-state'
import { PageContainer } from '@/shared/components/page-container'
import { Skeleton } from '@/shared/components/skeleton'
import { formatEthDisplay } from '@/shared/lib/eth'
import { checkoutAttempt } from '@/shared/session/checkout-attempt'
import { useSession } from '@/shared/session/use-session'

import { useOrder } from './api'
import { Receipt } from './components/receipt'

/**
 * Pedido: pendente (aguardando), confirmado (RECIBO) ou recusado. O recibo só aparece quando o
 * servidor diz `confirmed` (nunca por suposição do cliente). Atualiza por socket e, como
 * reconciliação, por REST; sobrevive a refresh e reconexão sem criar outra compra.
 */
export function OrderPage({ orderId }: { orderId: string }) {
  const session = useSession()
  const query = useOrder(orderId)
  const status = query.data?.status
  const userId = session?.userId

  // Estado terminal: a tentativa de compra acabou (nova compra = nova chave).
  useEffect(() => {
    if (userId && status && status !== 'pending') checkoutAttempt.clear(userId)
  }, [userId, status])

  if (query.status === 'pending') {
    return (
      <PageContainer className="py-10" aria-busy="true" aria-label="Carregando pedido">
        <Skeleton className="mx-auto h-96 w-full max-w-2xl rounded-3xl" />
      </PageContainer>
    )
  }
  if (query.status === 'error') {
    if (isApiError(query.error) && query.error.code === 'NOT_FOUND') {
      return (
        <NotFoundState title="Pedido não encontrado" text="Este pedido não existe ou não é seu." />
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

  const order = query.data
  if (order.status === 'confirmed') {
    return (
      <PageContainer className="py-6 lg:py-10">
        <Receipt order={order} />
      </PageContainer>
    )
  }

  if (order.status === 'rejected') {
    return (
      <PageContainer className="py-10">
        <section
          role="alert"
          className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-3xl bg-card p-8 text-center"
        >
          <TriangleAlert className="size-10 text-orange" aria-hidden="true" />
          <h1 className="text-xl font-bold">Pagamento recusado</h1>
          <p className="text-muted-foreground">
            {order.rejectionReason ?? 'A carteira recusou a transação.'} Seus itens continuam no
            carrinho.
          </p>
          <Button asChild>
            <Link to="/carrinho">Voltar ao carrinho</Link>
          </Button>
        </section>
      </PageContainer>
    )
  }

  return (
    <PageContainer className="py-10">
      <section className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-3xl bg-card p-8 text-center">
        <Loader2
          className="size-10 animate-spin text-orange motion-reduce:animate-none"
          aria-hidden="true"
        />
        <h1 className="text-xl font-bold">Aguardando confirmação</h1>
        <p role="status" className="text-muted-foreground">
          Seu pedido {order.id} foi enviado à carteira ({formatEthDisplay(order.total)} ETH). A
          página atualiza sozinha quando a transação for confirmada ou recusada.
        </p>
      </section>
    </PageContainer>
  )
}
