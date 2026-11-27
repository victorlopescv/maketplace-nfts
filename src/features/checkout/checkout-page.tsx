import { Link } from '@tanstack/react-router'

import { PageContainer } from '@/shared/components/page-container'

import { BuyerFields } from './components/buyer-fields'
import { CheckoutEmpty, CheckoutFailed, CheckoutLoading } from './components/checkout-states'
import { PaymentPanel } from './components/payment-panel'
import { useCheckout } from './hooks/use-checkout'

/**
 * Pagamento: dados do colecionador, carteira e rede, revisão e envio. Revalida tudo no servidor
 * (cotação, estoque, cupom, taxa); qualquer mudança exige NOVA confirmação. O clique duplo e o
 * reenvio após timeout não duplicam o pedido (chave de idempotência). A lógica vive em `useCheckout`.
 */
export function CheckoutPage() {
  const model = useCheckout()
  const { cart, wallets, form } = model

  if (cart.status === 'pending' || wallets.status === 'pending') return <CheckoutLoading />
  if (cart.status === 'error' || wallets.status === 'error') {
    return (
      <CheckoutFailed
        error={cart.error ?? wallets.error}
        onRetry={() => {
          void cart.refetch()
          void wallets.refetch()
        }}
      />
    )
  }
  if (cart.data.items.length === 0) return <CheckoutEmpty />

  return (
    <PageContainer className="flex flex-col gap-6 py-6 lg:py-10">
      <nav aria-label="Você está em">
        <ol className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <li>
            <Link to="/" className="hover:text-orange">
              Início
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/carrinho" className="hover:text-orange">
              Carrinho
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">
            Pagamento
          </li>
        </ol>
      </nav>
      <h1 className="text-xl font-bold lg:text-2xl">Pagamento com carteira</h1>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <form
          id="checkout-form"
          noValidate
          onChange={model.saveDraft}
          onSubmit={(event) => {
            void model.submit(event)
          }}
          className="rounded-2xl bg-card p-5"
        >
          <BuyerFields register={form.register} errors={form.formState.errors} />
        </form>
        <PaymentPanel model={model} />
      </div>
    </PageContainer>
  )
}
