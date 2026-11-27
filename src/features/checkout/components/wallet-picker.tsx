import { Link } from '@tanstack/react-router'
import { useId } from 'react'

import { Button } from '@/components/ui/button'
import { Network, type Wallet } from '@/contracts'
import { isApiError } from '@/shared/api/api-error'
import { NETWORK_NAMES, WALLET_TYPE_LABELS, shortHash } from '@/shared/lib/wallet-labels'
import { cn } from '@/lib/utils'
import { useConnectWallet, useDisconnectWallet } from '@/features/wallets'

type WalletPickerProps = {
  wallets: readonly Wallet[]
  selectedId: string | null
  onSelect: (walletId: string) => void
  network: Network
  onNetworkChange: (network: Network) => void
}

/**
 * "Carteira e rede": escolhe entre as carteiras CADASTRADAS, conecta/desconecta (simulação,
 * com recusa possível) e escolhe a rede. A compra só segue com carteira conectada e na rede certa.
 */
export function WalletPicker({
  wallets,
  selectedId,
  onSelect,
  network,
  onNetworkChange,
}: WalletPickerProps) {
  const name = useId()
  const connect = useConnectWallet()
  const disconnect = useDisconnectWallet()
  const selected = wallets.find((wallet) => wallet.id === selectedId)
  const busy = connect.isPending || disconnect.isPending
  const rejected =
    connect.isError && isApiError(connect.error) && connect.error.code === 'WALLET_REJECTED'

  if (wallets.length === 0) {
    return (
      <p className="text-muted-foreground">
        Você ainda não tem uma carteira cadastrada. Preencha e salve o formulário “Carteira do
        colecionador” para continuar (ou use{' '}
        <Link
          to="/conta/carteiras"
          className="font-bold text-orange underline underline-offset-4 hover:no-underline"
        >
          Minha conta
        </Link>
        ).
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <fieldset>
        <legend className="mb-2 text-base font-bold">Carteira e rede</legend>
        <div className="flex flex-col gap-2">
          {wallets.map((wallet) => (
            <label
              key={wallet.id}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-lg border border-input p-3 has-checked:border-orange has-focus-visible:outline-2 has-focus-visible:outline-ring',
              )}
            >
              <input
                type="radio"
                name={name}
                value={wallet.id}
                checked={wallet.id === selectedId}
                onChange={() => {
                  connect.reset()
                  onSelect(wallet.id)
                }}
                className="size-5 accent-orange"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">
                  {wallet.nickname} · {WALLET_TYPE_LABELS[wallet.walletType]}
                </span>
                <span className="block text-muted-foreground">
                  {shortHash(wallet.address)} · {NETWORK_NAMES[wallet.network]}
                </span>
              </span>
              <span
                className={
                  wallet.connection === 'connected' ? 'text-orange' : 'text-muted-foreground'
                }
              >
                {wallet.connection === 'connected' ? 'Conectada' : 'Desconectada'}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {selected ? (
        <div className="flex flex-wrap items-center gap-3">
          {selected.connection === 'connected' ? (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                disconnect.mutate(selected.id)
              }}
            >
              Desconectar carteira
            </Button>
          ) : (
            <Button
              disabled={busy}
              onClick={() => {
                connect.mutate(selected.id)
              }}
            >
              {connect.isPending ? 'Conectando…' : 'Conectar carteira'}
            </Button>
          )}
          {rejected ? (
            <p role="alert" className="text-red-300">
              A conexão foi recusada na carteira. Tente de novo.
            </p>
          ) : null}
        </div>
      ) : null}

      <label className="flex flex-col gap-1.5">
        <span className="font-medium">Rede</span>
        <select
          name="rede"
          value={network}
          onChange={(event) => {
            const next = Network.safeParse(event.target.value)
            if (next.success) onNetworkChange(next.data)
          }}
          className="h-11 rounded-md border border-input bg-brown-warm px-2 text-foreground"
        >
          {Network.options.map((option) => (
            <option key={option} value={option}>
              {NETWORK_NAMES[option]}
            </option>
          ))}
        </select>
      </label>
      {selected && selected.network !== network ? (
        <p role="status" className="text-orange">
          A carteira selecionada está na rede {NETWORK_NAMES[selected.network]}. Escolha a mesma
          rede para continuar.
        </p>
      ) : null}
    </div>
  )
}
