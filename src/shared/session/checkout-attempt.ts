import { session } from '@/shared/lib/storage'

import type { CreateOrderBody } from '@/contracts'

/**
 * Tentativa de compra em andamento (sessionStorage, por usuário). Guarda a CHAVE DE
 * IDEMPOTÊNCIA e o corpo enviado: se a resposta se perder (timeout, refresh, queda), reenviar
 * com a mesma chave recupera o MESMO pedido, sem criar outro (enunciado §3 e §6).
 */
export type CheckoutAttempt = {
  key: string
  /** Conteúdo do pedido: chave igual com conteúdo diferente é conflito no servidor. */
  fingerprint: string
  body: CreateOrderBody
  /** Preenchido quando o servidor já devolveu o pedido. */
  orderId?: string
}

const storageKey = (userId: string): string => `checkout-attempt:${userId}`

function isAttempt(value: unknown): value is CheckoutAttempt {
  return (
    typeof value === 'object' &&
    value !== null &&
    'key' in value &&
    typeof value.key === 'string' &&
    'fingerprint' in value &&
    typeof value.fingerprint === 'string' &&
    'body' in value
  )
}

export const checkoutAttempt = {
  get(userId: string): CheckoutAttempt | null {
    const raw = session.get(storageKey(userId))
    if (!raw) return null
    try {
      const parsed: unknown = JSON.parse(raw)
      return isAttempt(parsed) ? parsed : null
    } catch {
      return null
    }
  },
  set(userId: string, attempt: CheckoutAttempt): void {
    session.set(storageKey(userId), JSON.stringify(attempt))
  },
  /** Estado terminal (confirmado/recusado) ou conteúdo inválido: esquece a tentativa. */
  clear(userId: string): void {
    session.remove(storageKey(userId))
  },
}
