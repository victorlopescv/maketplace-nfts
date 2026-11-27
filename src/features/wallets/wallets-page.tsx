import { useState } from 'react'

import { Button } from '@/components/ui/button'
import type { Wallet, WalletRole } from '@/contracts'
import { ErrorState } from '@/shared/components/error-state'
import { Skeleton } from '@/shared/components/skeleton'

import { useWallets } from './api'
import { WalletForm } from './components/wallet-form'

const COPY: Record<WalletRole, { title: string; empty: string }> = {
  primary: {
    title: 'Carteira principal',
    empty: 'Você ainda não adicionou uma carteira principal.',
  },
  secondary: {
    title: 'Carteira secundária',
    empty: 'Você ainda não adicionou uma carteira secundária.',
  },
}

function WalletSection({
  kind,
  wallet,
  primary,
}: {
  kind: WalletRole
  wallet: Wallet | undefined
  primary: Wallet | undefined
}) {
  const [adding, setAdding] = useState(false)
  const id = `carteira-${kind}`
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="text-base font-bold">
          {COPY[kind].title}
        </h2>
        {!wallet && !adding ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setAdding(true)
            }}
          >
            Adicionar
            <span className="sr-only">
              {' '}
              carteira {kind === 'primary' ? 'principal' : 'secundária'}
            </span>
          </Button>
        ) : null}
      </div>
      {kind === 'primary' ? (
        <p className="text-muted-foreground">
          Estas carteiras ficam disponíveis no pagamento e para receber NFTs comprados.
        </p>
      ) : null}
      {wallet ? <WalletForm role={kind} wallet={wallet} /> : null}
      {!wallet && adding ? (
        <WalletForm
          role={kind}
          {...(primary ? { primary } : {})}
          onSaved={() => {
            setAdding(false)
          }}
        />
      ) : null}
      {!wallet && !adding ? <p className="text-muted-foreground">{COPY[kind].empty}</p> : null}
    </section>
  )
}

/** Carteiras: principal e secundária (uma de cada), cadastro e edição com validação por rede. */
export function WalletsPage() {
  const query = useWallets()
  const items = query.data?.items
  const primary = items?.find((wallet) => wallet.role === 'primary')
  const secondary = items?.find((wallet) => wallet.role === 'secondary')

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-xl font-bold">Carteiras</h1>
      {query.status === 'pending' ? (
        <div aria-busy="true" aria-label="Carregando carteiras" className="flex flex-col gap-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      ) : null}
      {query.status === 'error' ? (
        <ErrorState
          error={query.error}
          onRetry={() => {
            void query.refetch()
          }}
        />
      ) : null}
      {query.status === 'success' ? (
        <>
          <WalletSection kind="primary" wallet={primary} primary={primary} />
          <WalletSection kind="secondary" wallet={secondary} primary={primary} />
        </>
      ) : null}
    </div>
  )
}
