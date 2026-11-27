import { Eye, EyeOff } from 'lucide-react'
import { useId, useState, type ComponentProps } from 'react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: string
  /** Mensagem de erro (cliente ou servidor): fica ligada ao campo por `aria-describedby`. */
  error?: string | undefined
  hint?: string
}

/**
 * Campo de formulário acessível: label visível ligado por `htmlFor`, `aria-invalid`,
 * `aria-describedby` (dica e erro) e, em senha, botão de mostrar/ocultar. Funciona com
 * `register()` do react-hook-form (repassa `ref`, `onChange`, `onBlur`).
 */
export function TextField({
  label,
  error,
  hint,
  type = 'text',
  required,
  ...inputProps
}: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-erro`
  const hintId = `${id}-dica`
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ')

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
      <div className="relative">
        <Input
          id={id}
          type={isPassword && visible ? 'text' : type}
          aria-required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn('h-11', isPassword && 'pr-12')}
          {...inputProps}
        />
        {isPassword ? (
          <button
            type="button"
            aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
            aria-pressed={visible}
            onClick={() => {
              setVisible((current) => !current)
            }}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-orange"
          >
            {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        ) : null}
      </div>
      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  )
}
