import type { z } from 'zod'

import type { ChangePasswordBodySchema, Profile, UpdateProfileBodySchema } from '@/contracts'

import { fail } from '../core/errors'
import { hashPassword, verifyPassword } from '../core/password'
import { commit, db } from '../db/database'
import type { UserRecord } from '../db/types'

function toProfile(user: UserRecord): Profile {
  return {
    id: user.id,
    displayName: user.displayName,
    username: user.username,
    email: user.email,
    ensName: user.ensName,
    walletNickname: user.walletNickname,
    avatarUrl: user.avatarUrl,
  }
}

function userById(userId: string): UserRecord {
  const user = db().users[userId]
  if (!user) throw fail.unauthenticated()
  return user
}

export function getProfile(userId: string): Profile {
  return toProfile(userById(userId))
}

export function updateProfile(
  userId: string,
  body: z.infer<typeof UpdateProfileBodySchema>,
): Profile {
  const user = userById(userId)
  const others = Object.values(db().users).filter((item) => item.id !== userId)
  if (others.some((item) => item.email === body.email)) {
    throw fail.conflict('EMAIL_TAKEN', 'Este e-mail já está em uso', [
      { field: 'email', message: 'Este e-mail já está em uso' },
    ])
  }
  if (others.some((item) => item.username.toLowerCase() === body.username.toLowerCase())) {
    throw fail.conflict('USERNAME_TAKEN', 'Este nome de usuário já está em uso', [
      { field: 'username', message: 'Este nome de usuário já está em uso' },
    ])
  }
  Object.assign(user, body)
  commit()
  return toProfile(user)
}

/** Troca a senha e encerra as outras sessões do usuário (a atual continua). */
export async function changePassword(
  userId: string,
  currentToken: string,
  body: z.infer<typeof ChangePasswordBodySchema>,
): Promise<void> {
  const user = userById(userId)
  const stored = { hash: user.passwordHash, salt: user.passwordSalt }
  if (!(await verifyPassword(body.currentPassword, stored))) {
    throw fail.validation([{ field: 'currentPassword', message: 'Senha atual incorreta' }])
  }
  if (await verifyPassword(body.newPassword, stored)) {
    throw fail.validation([
      { field: 'newPassword', message: 'A nova senha deve ser diferente da atual' },
    ])
  }
  const { hash, salt } = await hashPassword(body.newPassword)
  user.passwordHash = hash
  user.passwordSalt = salt
  for (const [token, session] of Object.entries(db().sessions)) {
    if (session.userId === userId && token !== currentToken) {
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete db().sessions[token]
    }
  }
  commit()
}

export function setAvatar(userId: string, dataUrl: string | null): Profile {
  const user = userById(userId)
  user.avatarUrl = dataUrl
  commit()
  return toProfile(user)
}
