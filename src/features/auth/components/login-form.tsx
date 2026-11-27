import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'

import { Button } from '@/components/ui/button'
import { LoginBodySchema } from '@/contracts'
import { isApiError } from '@/shared/api/api-error'
import { TextField } from '@/shared/components/text-field'
import { applyServerErrors } from '@/shared/lib/apply-server-errors'

import { useLogin } from '../api'

type Input = z.input<typeof LoginBodySchema>
type Output = z.output<typeof LoginBodySchema>

function loginError(error: unknown): string {
  if (isApiError(error)) {
    if (error.code === 'INVALID_CREDENTIALS') return 'E-mail ou senha incorretos.'
    if (error.retryable) return 'Não foi possível conectar ao servidor. Tente de novo.'
  }
  return 'Não foi possível entrar. Tente de novo.'
}

/** Login: valida no cliente (mesmo schema do servidor), mostra erros por campo e do servidor. */
export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(LoginBodySchema),
    defaultValues: { email: '', password: '' },
  })
  const login = useLogin()
  const [formError, setFormError] = useState<string | null>(null)
  const { errors } = form.formState

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null)
    login.mutate(values, {
      onSuccess,
      onError: (error) => {
        if (!applyServerErrors(form.setError, ['email', 'password'], error)) {
          setFormError(loginError(error))
        }
      },
    })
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
        autoComplete="current-password"
        required
        error={errors.password?.message}
        {...form.register('password')}
      />
      {formError ? (
        <p role="alert" className="text-red-300">
          {formError}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={login.isPending}>
        {login.isPending ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  )
}
