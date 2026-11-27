import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { Button } from '@/components/ui/button'
import { isApiError } from '@/shared/api/api-error'
import { TextField } from '@/shared/components/text-field'
import { applyServerErrors } from '@/shared/lib/apply-server-errors'

import { useRegister } from '../api'
import { RegisterFormSchema, type RegisterFormInput, type RegisterFormOutput } from '../schemas'

function registerError(error: unknown): string {
  if (isApiError(error) && error.retryable) {
    return 'Não foi possível conectar ao servidor. Tente de novo.'
  }
  return 'Não foi possível criar a conta. Tente de novo.'
}

/** Cadastro: validação no cliente, conflito (e-mail/usuário já em uso) mostrado no campo. */
export function RegisterForm({ onSuccess }: { onSuccess: () => void }) {
  const form = useForm<RegisterFormInput, unknown, RegisterFormOutput>({
    resolver: zodResolver(RegisterFormSchema),
    defaultValues: { username: '', email: '', password: '', confirmPassword: '' },
  })
  const registration = useRegister()
  const [formError, setFormError] = useState<string | null>(null)
  const { errors } = form.formState

  const onSubmit = form.handleSubmit(({ username, email, password }) => {
    setFormError(null)
    registration.mutate(
      { username, email, password },
      {
        onSuccess,
        onError: (error) => {
          if (!applyServerErrors(form.setError, ['username', 'email', 'password'], error)) {
            setFormError(registerError(error))
          }
        },
      },
    )
  })

  return (
    <form
      onSubmit={(event) => {
        void onSubmit(event)
      }}
      noValidate
      className="flex flex-col gap-4"
    >
      <TextField
        label="Nome de usuário"
        autoComplete="username"
        required
        error={errors.username?.message}
        {...form.register('username')}
      />
      <TextField
        label="E-mail"
        type="email"
        autoComplete="email"
        required
        error={errors.email?.message}
        {...form.register('email')}
      />
      <TextField
        label="Senha"
        type="password"
        autoComplete="new-password"
        required
        hint="Mínimo de 8 caracteres, com letra e número."
        error={errors.password?.message}
        {...form.register('password')}
      />
      <TextField
        label="Confirmar senha"
        type="password"
        autoComplete="new-password"
        required
        error={errors.confirmPassword?.message}
        {...form.register('confirmPassword')}
      />
      {formError ? (
        <p role="alert" className="text-red-300">
          {formError}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={registration.isPending}>
        {registration.isPending ? 'Criando conta…' : 'Criar conta'}
      </Button>
    </form>
  )
}
