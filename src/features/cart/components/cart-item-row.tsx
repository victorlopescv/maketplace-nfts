import { Link } from '@tanstack/react-router'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { MAX_QUANTITY_PER_LINE, type CartItem } from '@/contracts'
import { NftImage } from '@/shared/components/nft-image'
import { QuantityStepper } from '@/shared/components/quantity-stepper'
import { formatEthDisplay, mulEth } from '@/shared/lib/eth'

import { useRemoveItem, useUpdateQuantity } from '../api'
import { cartErrorMessage } from '../cart-errors'

/**
 * Linha do carrinho: quantidade (limitada pela disponibilidade e por 10), remover e avisos em
 * texto quando a edição esgotou ou tem menos unidades que o pedido. O servidor decide: a
 * resposta de cada mutation substitui o carrinho no cache.
 */
export function CartItemRow({ item }: { item: CartItem }) {
  const update = useUpdateQuantity()
  const remove = useRemoveItem()
  const busy = update.isPending || remove.isPending
  const soldOut = item.available === 0
  const short = !soldOut && item.quantity > item.available

  return (
    <li className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 rounded-2xl bg-card p-3 lg:grid-cols-[6rem_minmax(0,1fr)_auto_auto_auto] lg:items-center lg:gap-6">
      <NftImage slug={item.image} alt={item.imageAlt} sizes="96px" className="rounded-xl" />

      <div className="min-w-0">
        <h3 className="font-bold">
          <Link to="/nft/$nftId" params={{ nftId: item.nftId }} className="hover:text-orange">
            {item.name}
          </Link>
        </h3>
        <p className="text-muted-foreground">
          ID do token: #{item.tokenId} · Edição {item.editionLabel}
        </p>
        <p className="font-bold text-orange">{formatEthDisplay(item.unitPrice)} ETH</p>
        {soldOut ? (
          <p role="alert" className="mt-1 text-red-300">
            Esta edição esgotou. Remova o item para continuar.
          </p>
        ) : null}
        {short ? (
          <p role="alert" className="mt-1 text-red-300">
            Restam apenas {item.available} unidades. Ajuste a quantidade.
          </p>
        ) : null}
      </div>

      <div className="col-span-2 flex items-center justify-between gap-4 lg:col-span-1 lg:justify-start">
        <QuantityStepper
          value={item.quantity}
          max={Math.min(item.available, MAX_QUANTITY_PER_LINE)}
          disabled={busy || soldOut}
          onChange={(quantity) => {
            update.mutate(
              { itemId: item.id, quantity },
              {
                onError: (error) => {
                  toast.error(cartErrorMessage(error))
                },
              },
            )
          }}
        />
        <p className="font-bold lg:hidden">
          {formatEthDisplay(mulEth(item.unitPrice, item.quantity))} ETH
        </p>
      </div>

      <p className="hidden min-w-28 text-right font-bold text-orange lg:block">
        {formatEthDisplay(mulEth(item.unitPrice, item.quantity))} ETH
      </p>

      <Button
        variant="ghost"
        size="icon"
        aria-label={`Remover ${item.name} do carrinho`}
        disabled={busy}
        className="col-start-2 justify-self-end lg:col-start-auto"
        onClick={() => {
          remove.mutate(item.id, {
            onSuccess: () => {
              toast.success(`${item.name} removido do carrinho.`)
            },
            onError: (error) => {
              toast.error(cartErrorMessage(error))
            },
          })
        }}
      >
        <Trash2 />
      </Button>
    </li>
  )
}
