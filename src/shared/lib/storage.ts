const PREFIX = 'kurio:'

/** localStorage/sessionStorage com namespace e sem lançar (modo privado, cota, SSR). */
function wrap(read: () => Storage) {
  return {
    get(key: string): string | null {
      try {
        return read().getItem(PREFIX + key)
      } catch {
        return null
      }
    },
    set(key: string, value: string): void {
      try {
        read().setItem(PREFIX + key, value)
      } catch {
        // sem persistência: o app segue funcionando em memória
      }
    },
    remove(key: string): void {
      try {
        read().removeItem(PREFIX + key)
      } catch {
        // idem
      }
    },
  }
}

export const local = wrap(() => localStorage)
export const session = wrap(() => sessionStorage)
