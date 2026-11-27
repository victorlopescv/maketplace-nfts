import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import type { z } from 'zod'

import { Button } from '@/components/ui/button'
import { UpdateProfileBodySchema, type Profile } from '@/contracts'
import { TextField } from '@/shared/components/text-field'
import { applyServerErrors } from '@/shared/lib/apply-server-errors'

import { useUpdateProfile } from '../api'

type Input = z.input<typeof UpdateProfileBodySchema>
type Output = z.output<typeof UpdateProfileBodySchema>

const FIELDS = ['displayName', 'username', 'email', 'ensName', 'walletNickname'] as const

/** Dados do perfil (campos do layout). Erros do servidor (e-mail/usuário em uso) vão ao campo. */
export function ProfileForm({ profile }: { profile: Profile }) {
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(UpdateProfileBodySchema),
    values: {
      displayName: profile.displayName,
      username: profile.username,
      email: profile.email,
      ensName: profile.ensName,
      walletNickname: profile.walletNickname,
    },
  })
  const update = useUpdateProfile()
  const { errors } = form.formState

  const onSubmit = form.handleSubmit((values) => {
    update.mutate(values, {
      onSuccess: () => {
        toast.success('Perfil atualizado.')
      },
      onError: (error) => {
        if (!applyServerErrors(form.setError, FIELDS, error)) {
          toast.error('Não foi possível salvar o perfil. Tente de novo.')
        }
      },
    })
  })

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void onSubmit(event)
      }}
      aria-label="Dados do perfil"
      className="flex flex-col gap-4"
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <TextField
          label="Nome de exibição"
          required
          autoComplete="name"
          error={errors.displayName?.message}
          {...form.register('displayName')}
        />
        <TextField
          label="Nome de usuário"
          required
          autoComplete="username"
          error={errors.username?.message}
          {...form.register('username')}
        />
        <TextField
          label="E-mail"
          type="email"
          required
          autoComplete="email"
          error={errors.email?.message}
          {...form.register('email')}
        />
        <TextField
          label="Nome ENS (.eth)"
          required
          hint="Sem o sufixo .eth"
          error={errors.ensName?.message}
          {...form.register('ensName')}
        />
        <TextField
          label="Apelido da carteira"
          required
          error={errors.walletNickname?.message}
          {...form.register('walletNickname')}
        />
      </div>
      <Button type="submit" className="self-start" disabled={update.isPending}>
        {update.isPending ? 'Salvando…' : 'Salvar'}
      </Button>
    </form>
  )
}
