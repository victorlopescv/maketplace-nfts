import { local } from '@/shared/lib/storage'

const STORAGE_KEY = 'session'

export interface StoredSession {
  token: string
  userId: string
  expiresAt: string
}

type Listener = () => void
type ExpiredListener = () => void

function read(): StoredSession | null {
  const raw = local.get(STORAGE_KEY)
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'token' in parsed &&
      'userId' in parsed &&
      'expiresAt' in parsed &&
      typeof parsed.token === 'string' &&
      typeof parsed.userId === 'string' &&
      typeof parsed.expiresAt === 'string'
    ) {
      return { token: parsed.token, userId: parsed.userId, expiresAt: parsed.expiresAt }
    }
  } catch {
    // JSON corrompido: trata como sem sessão
  }
  return null
}

let current: StoredSession | null = read()
const listeners = new Set<Listener>()
const expiredListeners = new Set<ExpiredListener>()

function emit(): void {
  for (const listener of listeners) listener()
}

/**
 * Sessão do usuário (token + id). Compatível com `useSyncExternalStore`.
 * Limitação documentada: o token fica em localStorage (sem cookie httpOnly: não há servidor real).
 */
export const sessionStore = {
  get: (): StoredSession | null => current,
  getToken: (): string | null => current?.token ?? null,

  set(next: StoredSession): void {
    current = next
    local.set(STORAGE_KEY, JSON.stringify(next))
    emit()
  },

  /** Logout voluntário. */
  clear(): void {
    current = null
    local.remove(STORAGE_KEY)
    emit()
  },

  /** O servidor recusou o token (401). Limpa e avisa quem trata a expiração (toast + redirect). */
  expire(): void {
    if (!current) return
    sessionStore.clear()
    for (const listener of expiredListeners) listener()
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },

  onExpired(listener: ExpiredListener): () => void {
    expiredListeners.add(listener)
    return () => {
      expiredListeners.delete(listener)
    }
  },
}
