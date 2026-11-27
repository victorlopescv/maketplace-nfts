import { Minus, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'

type QuantityStepperProps = {
  value: number
  max: number
  onChange: (value: number) => void
  disabled?: boolean
}

/** Quantidade inteira entre 1 e `max` (disponibilidade e limite por compra). */
export function QuantityStepper({ value, max, onChange, disabled = false }: QuantityStepperProps) {
  return (
    <div role="group" aria-label="Quantidade" className="inline-flex items-center gap-2">
      <Button
        size="icon"
        className="rounded-full"
        aria-label="Diminuir quantidade"
        disabled={disabled || value <= 1}
        onClick={() => {
          onChange(value - 1)
        }}
      >
        <Minus />
      </Button>
      <output aria-live="polite" className="min-w-8 text-center text-base font-bold">
        {value}
      </output>
      <Button
        size="icon"
        className="rounded-full"
        aria-label="Aumentar quantidade"
        disabled={disabled || value >= max}
        onClick={() => {
          onChange(value + 1)
        }}
      >
        <Plus />
      </Button>
    </div>
  )
}
