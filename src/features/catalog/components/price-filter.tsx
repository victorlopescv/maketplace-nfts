import { Slider } from 'radix-ui'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { formatEthDisplay } from '@/shared/lib/eth'

type PriceFilterProps = {
  /** Limites do catálogo inteiro (`priceRange` da API). */
  range: { min: string; max: string }
  /** Valores aplicados na URL (se houver). */
  applied: { min: string | undefined; max: string | undefined }
  onApply: (min: string | undefined, max: string | undefined) => void
}

const STEP = 0.01

/**
 * Faixa de preço com dois polegares (Radix Slider: teclado, setas, Home/End, `aria-valuetext`).
 * O valor só vai para a URL em "Aplicar" (evita uma consulta por pixel arrastado).
 * Deixe a `key` mudar quando a URL mudar, para o controle voltar ao valor aplicado.
 */
export function PriceFilter({ range, applied, onApply }: PriceFilterProps) {
  const low = Number(range.min)
  const high = Number(range.max)
  const [values, setValues] = useState<[number, number]>([
    applied.min ? Number(applied.min) : low,
    applied.max ? Number(applied.max) : high,
  ])
  const disabled = high <= low

  function apply(): void {
    const [from, to] = values
    onApply(from <= low ? undefined : from.toFixed(2), to >= high ? undefined : to.toFixed(2))
  }

  return (
    <div className="flex flex-col gap-3">
      <Slider.Root
        className="relative flex h-6 w-full touch-none items-center select-none"
        min={low}
        max={high}
        step={STEP}
        value={values}
        disabled={disabled}
        onValueChange={([from = low, to = high]) => {
          setValues([from, to])
        }}
      >
        <Slider.Track className="relative h-1 grow rounded-full bg-brown-warm">
          <Slider.Range className="absolute h-full rounded-full bg-orange-detail" />
        </Slider.Track>
        {['Preço mínimo', 'Preço máximo'].map((label) => (
          <Slider.Thumb
            key={label}
            aria-label={label}
            className="block size-6 rounded-full border-2 border-orange bg-brown-dark transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        ))}
      </Slider.Root>
      <p>
        Preço: {formatEthDisplay(values[0].toFixed(2))} – {formatEthDisplay(values[1].toFixed(2))}{' '}
        ETH
      </p>
      <Button
        size="sm"
        variant="outline"
        onClick={apply}
        disabled={disabled}
        className="self-start"
      >
        Aplicar
      </Button>
    </div>
  )
}
