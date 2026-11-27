import type { z } from 'zod'

import type {
  CurrentSession,
  LoginBodySchema,
  RegisterBodySchema,
  Session,
  User,
} from '@/contracts'

import { clock } from '../core/clock'
import { fail } from '../core/errors'
import { hashPassword, verifyPassword } from '../core/password'
import { commit, currentScenario, db, nextId } from '../db/database'
import { runtime } from '../db/runtime'
import type { UserRecord } from '../db/types'

export const SESSION_TTL_MS = 2 * 60 * 60 * 1000

export function toUser(record: UserRecord): User {
  return {
    id: record.id,
    username: record.username,
    displayName: record.displayName,
    email: record.email,
    avatarUrl: record.avatarUrl,
  }
}

function openSession(user: UserRecord): Session {
  const token = crypto.randomUUID()
  const expiresAt = clock.now() + SESSION_TTL_MS
  db().sessions[token] = { userId: user.id, expiresAt }
  commit()
  return { token, expiresAt: new Date(expiresAt).toISOString(), user: toUser(user) }
}

function findByEmail(email: string): UserRecord | undefined {
  return Object.values(db().users).find((user) => user.email === email)
}

function findByUsername(username: string): UserRecord | undefined {
  const wanted = username.toLowerCase()
  return Object.values(db().users).find((user) => user.username.toLowerCase() === wanted)
}

export async function register(body: z.infer<typeof RegisterBodySchema>): Promise<Session> {
  if (currentScenario().auth.forceEmailTaken || findByEmail(body.email)) {
    throw fail.conflict('EMAIL_TAKEN', 'Este e-mail já está em uso', [
      { field: 'email', message: 'Este e-mail já está em uso' },
    ])
  }
  if (findByUsername(body.username)) {
    throw fail.conflict('USERNAME_TAKEN', 'Este nome de usuário já está em uso', [
      { field: 'username', message: 'Este nome de usuário já está em uso' },
    ])
  }
  const { hash, salt } = await hashPassword(body.password)
  const record: UserRecord = {
    id: nextId('u'),
    username: body.username,
    displayName: body.username,
    email: body.email,
    ensName: body.username
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .padEnd(3, '0'),
    walletNickname: 'Principal',
    avatarUrl: null,
    passwordHash: hash,
    passwordSalt: salt,
  }
  db().users[record.id] = record
  commit()
  return openSession(record)
}

/** Mesma resposta para e-mail inexistente e senha errada (não revela quais e-mails existem). */
export async function login(body: z.infer<typeof LoginBodySchema>): Promise<Session> {
  const user = findByEmail(body.email)
  if (!user) {
    await hashPassword(body.password) // iguala o custo de tempo ao caso "usuário existe"
    throw fail.invalidCredentials()
  }
  const valid = await verifyPassword(body.password, {
    hash: user.passwordHash,
    salt: user.passwordSalt,
  })
  if (!valid) throw fail.invalidCredentials()
  return openSession(user)
}

export type Authenticated = { user: UserRecord; token: string }

/** Valida o token. Desconhecido → 401 UNAUTHENTICATED; vencido → 401 SESSION_EXPIRED. */
export function authenticate(token: string | null): Authenticated {
  if (!token) throw fail.unauthenticated()
  const session = db().sessions[token]
  const user = session ? db().users[session.userId] : undefined
  if (!session || !user) throw fail.unauthenticated()

  const expireAfter = currentScenario().auth.expireSessionAfterRequests
  const requests = runtime.hitSession(token)
  if (expireAfter !== null && requests > expireAfter && session.expiresAt > 0) {
    session.expiresAt = 0
    commit()
  }
  if (clock.now() >= session.expiresAt) throw fail.sessionExpired()
  return { user, token }
}

export function currentSession(auth: Authenticated): CurrentSession {
  const session = db().sessions[auth.token]
  return {
    expiresAt: new Date(session?.expiresAt ?? 0).toISOString(),
    user: toUser(auth.user),
  }
}

export function logout(token: string): void {
  // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
  delete db().sessions[token]
  commit()
}

/** Expira todas as sessões agora (controle de testes: "sessão expirou durante a navegação"). */
export function expireAllSessions(): number {
  let expired = 0
  for (const session of Object.values(db().sessions)) {
    if (session.expiresAt > 0) {
      session.expiresAt = 0
      expired += 1
    }
  }
  commit()
  return expired
}
