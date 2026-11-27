import { session } from '@/shared/lib/storage'

/** Dados do colecionador digitados no pagamento (nunca senha). */
export type BuyerDraft = {
  displayName: string
  username: string
  email: string
  profileName: string
  note: string
}

const storageKey = (userId: string): string => `checkout-draft:${userId}`

function isDraft(value: unknown): value is BuyerDraft {
  return (
    typeof value === 'object' &&
    value !== null &&
    'displayName' in value &&
    typeof value.displayName === 'string' &&
    'username' in value &&
    typeof value.username === 'string' &&
    'email' in value &&
    typeof value.email === 'string' &&
    'profileName' in value &&
    typeof value.profileName === 'string' &&
    'note' in value &&
    typeof value.note === 'string'
  )
}

/**
 * Rascunho do formulário de pagamento (sessionStorage, por usuário). Se a sessão expirar no
 * meio do checkout, o login volta para cá e o formulário é restaurado (enunciado §3).
 */
export const checkoutDraft = {
  get(userId: string): BuyerDraft | null {
    const raw = session.get(storageKey(userId))
    if (!raw) return null
    try {
      const parsed: unknown = JSON.parse(raw)
      return isDraft(parsed) ? parsed : null
    } catch {
      return null
    }
  },
  set(userId: string, draft: BuyerDraft): void {
    session.set(storageKey(userId), JSON.stringify(draft))
  },
  clear(userId: string): void {
    session.remove(storageKey(userId))
  },
}
