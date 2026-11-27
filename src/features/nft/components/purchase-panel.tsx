import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { MAX_QUANTITY_PER_LINE, type Nft } from '@/contracts'
import { useAddToCart } from '@/features/cart'
import { FavoriteButton } from '@/features/favorites'
import { isApiError } from '@/shared/api/api-error'

import { EditionPicker } from './edition-picker'
import { QuantityStepper } from '@/shared/components/quantity-stepper'

function purchaseError(error: unknown): string {
  if (isApiError(error)) {
    if (error.code === 'OUT_OF_STOCK') {
      return error.available === 0
        ? 'Esta edição esgotou.'
        : `Restam apenas ${(error.available ?? 0).toString()} unidades desta edição.`
    }
    if (error.code === 'NFT_NOT_FOUND') return 'Este NFT não está mais disponível.'
    if (error.retryable) return 'Não foi possível falar com o servidor. Tente de novo.'
  }
  return 'Não foi possível adicionar ao carrinho. Tente de novo.'
}

/**
 * Escolha de edição e quantidade, compra e favoritos. A quantidade é limitada pela
 * disponibilidade da edição e por `MAX_QUANTITY_PER_LINE`; o limite é derivado a cada render
 * (se a disponibilidade mudar, o valor se ajusta, sem efeitos).
 */
export function PurchasePanel({ nft }: { nft: Nft }) {
  const firstOpen = nft.editions.find((edition) => edition.available > 0) ?? nft.editions[0]
  const [editionId, setEditionId] = useState(firstOpen?.id ?? '')
  const [requested, setRequested] = useState(1)
  const navigate = useNavigate()
  const addToCart = useAddToCart()

  const edition = nft.editions.find((item) => item.id === editionId) ?? firstOpen
  const max = Math.min(edition?.available ?? 0, MAX_QUANTITY_PER_LINE)
  const soldOut = max === 0
  const quantity = soldOut ? 1 : Math.min(Math.max(requested, 1), max)

  function buy(): void {
    if (!edition || soldOut) return
    addToCart.mutate(
      { nftId: nft.id, editionId: edition.id, quantity },
      {
        onSuccess: () => {
          void navigate({ to: '/carrinho' })
        },
      },
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <EditionPicker
        editions={nft.editions}
        value={edition?.id ?? ''}
        onChange={(id) => {
          setEditionId(id)
          addToCart.reset()
        }}
      />

      <p role="status" className="text-muted-foreground">
        {soldOut
          ? 'Esta edição está esgotada.'
          : `Disponíveis: ${(edition?.available ?? 0).toString()} · limite de ${max.toString()} por compra`}
      </p>

      <div className="flex flex-wrap items-center gap-4 max-lg:fixed max-lg:-bottom-[1px] max-lg:z-50 max-lg:p-6 max-lg:bg-[#241612] max-lg:left-0 rounded-t-3xl max-lg:w-full">
        <QuantityStepper
          value={quantity}
          max={max}
          disabled={soldOut}
          onChange={(next) => {
            setRequested(next)
            addToCart.reset()
          }}
        />
        <Button
          className="min-w-36 flex-1 uppercase lg:flex-none"
          disabled={soldOut || addToCart.isPending}
          onClick={buy}
        >
          {addToCart.isPending ? 'Adicionando…' : 'Comprar'}
        </Button>
        <FavoriteButton nftId={nft.id} nftName={nft.name} variant="labelled" />
      </div>

      {addToCart.isError ? (
        <p role="alert" className="text-red-300">
          {purchaseError(addToCart.error)}
        </p>
      ) : null}
    </div>
  )
}
