import { X } from 'lucide-react'
import { useId, useState, type SubmitEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CouponBodySchema, type Cart } from '@/contracts'
import { isApiError } from '@/shared/api/api-error'

import { useApplyCoupon, useRemoveCoupon } from '../api'

function couponError(error: unknown): string {
  if (isApiError(error)) {
    if (error.code === 'COUPON_EXPIRED') return 'Este cupom expirou.'
    if (error.code === 'COUPON_INVALID') return 'Cupom inválido.'
    if (error.retryable) return 'Não foi possível validar o cupom agora. Tente de novo.'
  }
  return 'Não foi possível aplicar o cupom.'
}

/** Aplicar e remover cupom, com erro de código inválido ou expirado ligado ao campo. */
export function CouponForm({ applied }: { applied: Cart['coupon'] }) {
  const id = useId()
  const [code, setCode] = useState('')
  const [clientError, setClientError] = useState<string | null>(null)
  const apply = useApplyCoupon()
  const remove = useRemoveCoupon()
  const error = clientError ?? (apply.isError ? couponError(apply.error) : null)

  function onSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault()
    const parsed = CouponBodySchema.safeParse({ code })
    if (!parsed.success) {
      setClientError('Informe o código do cupom.')
      return
    }
    setClientError(null)
    apply.mutate(parsed.data.code, {
      onSuccess: () => {
        setCode('')
      },
    })
  }

  if (applied) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-md bg-brown-warm px-3 py-2">
        <p>
          Cupom <strong className="text-orange">{applied.code}</strong> aplicado (-{applied.percent}
          %)
        </p>
        <Button
          variant="ghost"
          size="sm"
          disabled={remove.isPending}
          onClick={() => {
            remove.mutate()
          }}
        >
          <X />
          Remover cupom
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
      <Label htmlFor={`${id}-cupom`} className="gap-0">
        Código promocional
      </Label>
      <div className="flex gap-2">
        <Input
          id={`${id}-cupom`}
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            setClientError(null)
            apply.reset()
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-cupom-erro` : undefined}
          placeholder="Digite o código"
          autoComplete="off"
          className="h-11"
        />
        <Button type="submit" className="h-11" disabled={apply.isPending}>
          Aplicar
        </Button>
      </div>
      {error ? (
        <p id={`${id}-cupom-erro`} role="alert" className="text-sm text-red-300">
          {error}
        </p>
      ) : null}
    </form>
  )
}
