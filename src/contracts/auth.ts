import { z } from 'zod'

import { Id, IsoDate } from './common'

export const UserSchema = z.object({
  id: Id,
  username: z.string(),
  displayName: z.string(),
  email: z.string(),
  avatarUrl: z.string().nullable(),
})
export type User = z.infer<typeof UserSchema>

export const PasswordSchema = z
  .string()
  .min(8, 'A senha deve ter ao menos 8 caracteres')
  .max(72, 'A senha deve ter no máximo 72 caracteres')
  .regex(/[A-Za-z]/, 'A senha deve ter ao menos uma letra')
  .regex(/\d/, 'A senha deve ter ao menos um número')

export const UsernameSchema = z
  .string()
  .trim()
  .min(3, 'O nome de usuário deve ter ao menos 3 caracteres')
  .max(24, 'O nome de usuário deve ter no máximo 24 caracteres')
  .regex(/^[A-Za-z0-9_]+$/, 'Use apenas letras, números e _')

export const EmailSchema = z
  .email('Informe um e-mail válido')
  .max(120, 'E-mail muito longo')
  .transform((value) => value.toLowerCase())

export const RegisterBodySchema = z.strictObject({
  username: UsernameSchema,
  email: EmailSchema,
  password: PasswordSchema,
})
export type RegisterBody = z.input<typeof RegisterBodySchema>

export const LoginBodySchema = z.strictObject({
  email: EmailSchema,
  password: z.string().min(1, 'Informe a senha').max(72),
})
export type LoginBody = z.input<typeof LoginBodySchema>

/** Resposta de login/cadastro. O token é opaco (Bearer). */
export const SessionSchema = z.object({
  token: z.string(),
  expiresAt: IsoDate,
  user: UserSchema,
})
export type Session = z.infer<typeof SessionSchema>

/** `GET /auth/session` */
export const CurrentSessionSchema = z.object({ expiresAt: IsoDate, user: UserSchema })
export type CurrentSession = z.infer<typeof CurrentSessionSchema>
