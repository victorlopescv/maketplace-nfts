import { Button } from '@/components/ui/button'
import { ErrorState } from '@/shared/components/error-state'
import { Skeleton } from '@/components/ui/skeleton'

import type { CheckoutModel } from '../hooks/use-checkout'
import { OrderSummary } from './order-summary'
import { WalletPicker } from './wallet-picker'

/**
 * Coluna de pagamento: resumo da cotação, avisos de mudança, carteira e rede, confirmação de
 * revisão e o botão "Confirmar compra" (que envia o formulário do colecionador).
 */
export function PaymentPanel({ model }: { model: CheckoutModel }) {
  const { quote, issues } = model
  return (
    <aside aria-label="Resumo e pagamento" className="flex flex-col gap-5 rounded-2xl bg-card p-5">
      {quote.status === 'pending' ? <Skeleton className="h-56 w-full" /> : null}
      {quote.status === 'error' ? (
        <ErrorState
          error={quote.error}
          onRetry={() => {
            void quote.refetch()
          }}
        />
      ) : null}
      {quote.status === 'success' ? <OrderSummary quote={quote.data} /> : null}

      {issues.length > 0 ? (
        <ul className="flex flex-col gap-1 text-orange">
          {issues.map((issue) => (
            <li key={`${issue.type}-${issue.itemId}`} role="status">
              {issue.message}
            </li>
          ))}
        </ul>
      ) : null}

      <WalletPicker
        wallets={model.wallets.data?.items ?? []}
        selectedId={model.selectedWallet?.id ?? null}
        onSelect={model.selectWallet}
        network={model.network}
        onNetworkChange={model.selectNetwork}
      />

      {model.requiresAck && quote.data && !model.blocking ? (
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="revisei-valores"
            checked={model.acknowledged}
            onChange={(event) => {
              model.acknowledge(event.target.checked)
            }}
            className="mt-1 size-5 accent-orange"
          />
          <span>Revisei as alterações de valores e quero continuar.</span>
        </label>
      ) : null}

      {model.submitError ? (
        <p role="alert" className="text-red-300">
          {model.submitError}
        </p>
      ) : null}
      {model.pending.length > 0 ? (
        <p className="text-sm text-muted-foreground">{model.pending.join(' ')}</p>
      ) : null}

      <Button type="submit" form="checkout-form" size="lg" disabled={!model.canSubmit}>
        {model.isSubmitting ? 'Enviando pedido…' : 'Confirmar compra'}
      </Button>
    </aside>
  )
}
