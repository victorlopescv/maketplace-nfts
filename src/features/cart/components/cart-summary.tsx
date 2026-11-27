import { Link, useRouter } from '@tanstack/react-router'

import { Button } from '@/components/ui/button'
import { useAuthPrompt } from '@/features/auth'
import { useSession } from '@/shared/session/use-session'
import type { Cart, Quote } from '@/contracts'
import { ErrorState } from '@/shared/components/error-state'
import { Skeleton } from '@/components/ui/skeleton'
import { formatEthDisplay } from '@/shared/lib/eth'

import { useCartQuote } from '../api'
import { CouponForm } from './coupon-form'

const BLOCKING: readonly Quote['issues'][number]['type'][] = ['OUT_OF_STOCK', 'EDITION_UNAVAILABLE']

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={strong ? 'text-base font-bold' : undefined}>{label}</dt>
      <dd className={strong ? 'text-lg font-bold text-orange' : undefined}>{value} ETH</dd>
    </div>
  )
}

function TotalsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      {['a', 'b', 'c', 'd'].map((id) => (
        <Skeleton key={id} className="h-6 w-full" />
      ))}
    </div>
  )
}

/**
 * Resumo: cupom + subtotal, desconto, taxa de rede e total. TODOS os valores vêm da cotação da
 * API (nenhuma conta de preço no cliente). Avisos da cotação (preço mudou, sem estoque) em texto.
 */
export function CartSummary({ cart }: { cart: Cart }) {
  const quote = useCartQuote()
  const session = useSession()
  const router = useRouter()
  const requestLogin = useAuthPrompt()
  const blocking = quote.data?.issues.some((issue) => BLOCKING.includes(issue.type)) ?? false

  return (
    <aside
      aria-labelledby="resumo-titulo"
      className="flex h-fit flex-col lg:gap-4 rounded-2xl bg-card p-5 gap-0 max-lg:fixed max-lg:-bottom-[1px] max-lg:z-50 max-lg:px-6 max-lg:pt-2 max-lg:pb-0 max-lg:bg-[#241612] max-lg:left-0 rounded-t-3xl max-lg:w-full"
    >
      <h2 id="resumo-titulo" className="text-lg font-bold">
        Resumo da carteira
      </h2>

      <CouponForm applied={cart.coupon} />

      <div aria-busy={quote.isFetching}>
        {quote.status === 'pending' ? <TotalsSkeleton /> : null}
        {quote.status === 'error' ? (
          <ErrorState
            error={quote.error}
            onRetry={() => {
              void quote.refetch()
            }}
          />
        ) : null}
        {quote.status === 'success' ? (
          <dl className="flex flex-col gap-2">
            <Row label="Subtotal" value={formatEthDisplay(quote.data.subtotal)} />
            <Row
              label="Desconto do lançamento"
              value={`(-) ${formatEthDisplay(quote.data.discount)}`}
            />
            <Row label="Taxa de rede" value={formatEthDisplay(quote.data.networkFee)} />
            <div className="my-1 border-t border-border" />
            <Row label="Total" value={formatEthDisplay(quote.data.total)} strong />
          </dl>
        ) : null}
      </div>

      {quote.data?.issues.map((issue) => (
        <p key={`${issue.type}-${issue.itemId}`} role="status" className="text-orange">
          {issue.message}
        </p>
      ))}

      <Button
        size="lg"
        disabled={blocking}
        onClick={() => {
          // Sem conta: login (modal/página) e depois o pagamento. Com conta: direto.
          if (session) void router.navigate({ to: '/pagamento' })
          else requestLogin({ redirect: '/pagamento' })
        }}
      >
        Conectar e finalizar
      </Button>
      {blocking ? (
        <p className="text-sm text-muted-foreground">
          Resolva os itens sem estoque para finalizar a compra.
        </p>
      ) : null}
      <Button asChild variant="ghost">
        <Link to="/">Continuar explorando</Link>
      </Button>
    </aside>
  )
}
