import { z } from 'zod'

import { EmailSchema, PasswordSchema, UsernameSchema } from '@/contracts'

/** Formulário de cadastro: os campos do contrato + confirmação de senha (só existe no cliente). */
export const RegisterFormSchema = z
  .object({
    username: UsernameSchema,
    email: EmailSchema,
    password: PasswordSchema,
    confirmPassword: z.string().min(1, 'Confirme a senha'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    error: 'As senhas não conferem',
  })

export type RegisterFormInput = z.input<typeof RegisterFormSchema>
export type RegisterFormOutput = z.output<typeof RegisterFormSchema>
