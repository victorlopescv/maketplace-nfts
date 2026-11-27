import { local } from '@/shared/lib/storage'

const STORAGE_KEY = 'guest-cart'

/** Id do carrinho do visitante (sobrevive ao refresh; é mesclado ao carrinho do usuário no login). */
export const guestCart = {
  getId(): string {
    const stored = local.get(STORAGE_KEY)
    if (stored) return stored
    const id = crypto.randomUUID()
    local.set(STORAGE_KEY, id)
    return id
  },
  peekId: (): string | null => local.get(STORAGE_KEY),
  clear: (): void => {
    local.remove(STORAGE_KEY)
  },
}
