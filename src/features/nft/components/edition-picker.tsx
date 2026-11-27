import { useId } from 'react'

import type { Edition } from '@/contracts'
import { cn } from '@/lib/utils'

type EditionPickerProps = {
  editions: readonly Edition[]
  value: string
  onChange: (editionId: string) => void
}

/**
 * Edições como grupo de rádios nativos (setas movem a seleção, leitor de tela anuncia
 * "1 de 3"). Edição esgotada fica desabilitada e diz "esgotada" em texto, não só na cor.
 */
export function EditionPicker({ editions, value, onChange }: EditionPickerProps) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-2 font-bold">Edição:</legend>
      <div className="flex flex-wrap gap-2">
        {editions.map((edition) => {
          const soldOut = edition.available === 0
          return (
            <label key={edition.id} className="relative">
              <input
                type="radio"
                name={name}
                value={edition.id}
                checked={edition.id === value}
                disabled={soldOut}
                onChange={() => {
                  onChange(edition.id)
                }}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full border border-orange-detail/50 px-4 transition-colors peer-checked:border-orange peer-checked:font-bold peer-checked:text-orange peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
                )}
              >
                {edition.label}
                {soldOut ? <span className="text-xs uppercase">esgotada</span> : null}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
