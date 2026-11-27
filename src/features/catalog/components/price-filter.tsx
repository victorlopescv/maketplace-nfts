import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { formatEthDisplay } from '@/shared/lib/eth'

type PriceFilterProps = {
  /** Limites do catálogo inteiro (`priceRange` da API). */
  range: { min: string; max: string }
  /** Valores aplicados na URL (se houver). */
  applied: { min: string | undefined; max: string | undefined }
  onApply: (min: string | undefined, max: string | undefined) => void
}

const STEP = 0.01
const THUMB_LABELS = ['Preço mínimo', 'Preço máximo']

/**
 * Faixa de preço com dois polegares (Slider do shadcn/ui sobre o Radix: teclado, setas, Home/End, `aria-valuetext`).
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
      <Slider
        min={low}
        max={high}
        step={STEP}
        value={values}
        disabled={disabled}
        thumbLabels={THUMB_LABELS}
        onValueChange={([from = low, to = high]) => {
          setValues([from, to])
        }}
      />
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
