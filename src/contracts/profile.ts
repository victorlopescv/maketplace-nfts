import { z } from 'zod'

import { EmailSchema, PasswordSchema, UsernameSchema } from './auth'
import { Id } from './common'

/** Nome ENS sem o sufixo (o layout fixa ".eth" num select). */
export const EnsNameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'O nome ENS deve ter ao menos 3 caracteres')
  .max(32, 'O nome ENS deve ter no máximo 32 caracteres')
  .regex(/^[a-z0-9-]+$/, 'Use apenas letras, números e hífen')

export const ProfileSchema = z.object({
  id: Id,
  displayName: z.string(),
  username: z.string(),
  email: z.string(),
  ensName: z.string(),
  walletNickname: z.string(),
  avatarUrl: z.string().nullable(),
})
export type Profile = z.infer<typeof ProfileSchema>

export const UpdateProfileBodySchema = z.strictObject({
  displayName: z.string().trim().min(2, 'Informe o nome de exibição').max(60),
  username: UsernameSchema,
  email: EmailSchema,
  ensName: EnsNameSchema,
  walletNickname: z.string().trim().min(2, 'Informe o apelido da carteira').max(40),
})
export type UpdateProfileBody = z.input<typeof UpdateProfileBodySchema>

export const ChangePasswordBodySchema = z.strictObject({
  currentPassword: z.string().min(1, 'Informe a senha atual').max(72),
  newPassword: PasswordSchema,
})
export type ChangePasswordBody = z.input<typeof ChangePasswordBodySchema>

export const AVATAR_MAX_BYTES = 200_000

/** Avatar já reduzido no cliente (canvas → WebP/PNG/JPEG). `null` remove. */
export const AvatarBodySchema = z.strictObject({
  dataUrl: z
    .string()
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/, 'Imagem inválida')
    .max(Math.ceil(AVATAR_MAX_BYTES * 1.4), 'Imagem muito grande')
    .nullable(),
})
export type AvatarBody = z.input<typeof AvatarBodySchema>
