import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import { PasswordSchema } from '@/contracts'
import { TextField } from '@/shared/components/text-field'
import { applyServerErrors } from '@/shared/lib/apply-server-errors'

import { useChangePassword } from '../api'

/** Formulário de senha: os campos do contrato + confirmação (só existe no cliente). */
const PasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a senha atual'),
    newPassword: PasswordSchema,
    confirmNewPassword: z.string().min(1, 'Confirme a nova senha'),
  })
  .refine((values) => values.newPassword === values.confirmNewPassword, {
    path: ['confirmNewPassword'],
    error: 'As senhas não conferem',
  })

type Input = z.input<typeof PasswordFormSchema>
type Output = z.output<typeof PasswordFormSchema>

const EMPTY: Input = { currentPassword: '', newPassword: '', confirmNewPassword: '' }

/** Alterar senha: a API confere a senha atual (erro no campo) e encerra as outras sessões. */
export function PasswordForm() {
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(PasswordFormSchema),
    defaultValues: EMPTY,
  })
  const change = useChangePassword()
  const { errors } = form.formState

  const onSubmit = form.handleSubmit(({ currentPassword, newPassword }) => {
    change.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          toast.success('Senha alterada.')
          form.reset(EMPTY)
        },
        onError: (error) => {
          if (!applyServerErrors(form.setError, ['currentPassword', 'newPassword'], error)) {
            toast.error('Não foi possível alterar a senha. Tente de novo.')
          }
        },
      },
    )
  })

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void onSubmit(event)
      }}
      aria-labelledby="alterar-senha"
      className="flex flex-col gap-4"
    >
      <h2 id="alterar-senha" className="text-base font-bold">
        Alterar senha
      </h2>
      <TextField
        label="Senha atual"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...form.register('currentPassword')}
      />
      <TextField
        label="Nova senha"
        type="password"
        autoComplete="new-password"
        hint="Mínimo de 8 caracteres, com letra e número."
        error={errors.newPassword?.message}
        {...form.register('newPassword')}
      />
      <TextField
        label="Confirmar nova senha"
        type="password"
        autoComplete="new-password"
        error={errors.confirmNewPassword?.message}
        {...form.register('confirmNewPassword')}
      />
      <Button type="submit" className="self-start" disabled={change.isPending}>
        {change.isPending ? 'Alterando…' : 'Alterar senha'}
      </Button>
    </form>
  )
}
