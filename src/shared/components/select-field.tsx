import { useId, type ComponentProps } from 'react'

import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

type SelectFieldProps = Omit<ComponentProps<'select'>, 'id'> & {
  label: string
  error?: string | undefined
  /** Texto da opção vazia ("Selecione uma rede"). */
  placeholder?: string
  options: readonly { value: string; label: string }[]
}

/** Select nativo com label ligado, `aria-invalid` e erro associado (funciona com `register()`). */
export function SelectField({
  label,
  error,
  placeholder,
  options,
  required,
  className,
  ...selectProps
}: SelectFieldProps) {
  const id = useId()
  const errorId = `${id}-erro`
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="gap-0">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-1 text-orange">
            *
          </span>
        ) : null}
      </Label>
      <select
        id={id}
        aria-required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          'h-11 rounded-md border border-input bg-brown-warm px-2 text-foreground outline-none focus-visible:border-ring aria-invalid:border-red-400',
          className,
        )}
        {...selectProps}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? (
        <p id={errorId} className="text-sm text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  )
}
