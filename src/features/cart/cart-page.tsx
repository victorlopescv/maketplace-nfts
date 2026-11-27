import { Link } from '@tanstack/react-router'

import { Button } from '@/components/ui/button'
import { EmptyState } from '@/shared/components/empty-state'
import { ErrorState } from '@/shared/components/error-state'
import { PageContainer } from '@/shared/components/page-container'
import { Skeleton } from '@/shared/components/skeleton'

import { useCart } from './api'
import { CartItemRow } from './components/cart-item-row'
import { CartSummary } from './components/cart-summary'

function CartSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Carregando carrinho"
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]"
    >
      <ul className="flex flex-col gap-3">
        {['a', 'b', 'c'].map((id) => (
          <li key={id}>
            <Skeleton className="h-[7.5rem] w-full rounded-2xl" />
          </li>
        ))}
      </ul>
      <Skeleton className="h-80 w-full rounded-2xl" />
    </div>
  )
}

/** Carrinho de NFTs: itens e resumo. Funciona como visitante e logado (mesmo carrinho depois do login). */
export function CartPage() {
  const cart = useCart()

  return (
    <PageContainer className="flex flex-col gap-6 py-6 lg:py-10">
      <h1 className="text-xl font-bold lg:text-2xl">Carrinho de NFTs</h1>

      {cart.status === 'pending' ? <CartSkeleton /> : null}
      {cart.status === 'error' ? (
        <ErrorState
          error={cart.error}
          onRetry={() => {
            void cart.refetch()
          }}
        />
      ) : null}
      {cart.status === 'success' && cart.data.items.length === 0 ? (
        <EmptyState
          title="Seu carrinho está vazio"
          description="Explore o mercado e adicione NFTs para ver o resumo aqui."
          action={
            <Button asChild>
              <Link to="/">Explorar NFTs</Link>
            </Button>
          }
        />
      ) : null}
      {cart.status === 'success' && cart.data.items.length > 0 ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <ul aria-label="Itens do carrinho" className="flex flex-col gap-3">
            {cart.data.items.map((item) => (
              <CartItemRow key={item.id} item={item} />
            ))}
          </ul>
          <CartSummary cart={cart.data} />
        </div>
      ) : null}
    </PageContainer>
  )
}
