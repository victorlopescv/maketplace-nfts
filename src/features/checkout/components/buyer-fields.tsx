import type { FieldErrors, UseFormRegister } from 'react-hook-form'

import { Label } from '@/components/ui/label'
import type { Buyer } from '@/contracts'
import { TextField } from '@/shared/components/text-field'

type BuyerFieldsProps = {
  register: UseFormRegister<Buyer>
  errors: FieldErrors<Buyer>
}

/** "Perfil do colecionador": campos do layout de pagamento (nome, usuário, e-mail, perfil, nota). */
export function BuyerFields({ register, errors }: BuyerFieldsProps) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-1 text-base font-bold">Perfil do colecionador</legend>
      <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-2">
        <TextField
          label="Nome de exibição"
          autoComplete="name"
          required
          error={errors.displayName?.message}
          {...register('displayName')}
        />
        <TextField
          label="Nome de usuário"
          autoComplete="username"
          required
          error={errors.username?.message}
          {...register('username')}
        />
        <TextField
          label="E-mail"
          type="email"
          autoComplete="email"
          required
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Nome do perfil"
          required
          error={errors.profileName?.message}
          {...register('profileName')}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="checkout-nota" className="gap-0">
          Observação do colecionador (opcional)
        </Label>
        <textarea
          id="checkout-nota"
          rows={4}
          maxLength={280}
          aria-invalid={errors.note ? true : undefined}
          className="rounded-md border border-input bg-brown-warm p-3 text-foreground outline-none focus-visible:border-ring"
          {...register('note')}
        />
        {errors.note?.message ? (
          <p className="text-sm text-red-300">{errors.note.message}</p>
        ) : null}
      </div>
    </fieldset>
  )
}
