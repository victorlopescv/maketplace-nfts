/**
 * Sinal de "mocks prontos". O render não espera o service worker (não pesa no LCP);
 * quem faz rede (Axios, socket) espera esta promessa. Com mocks desligados, resolve já.
 */
let resolveReady: () => void = () => undefined

export const mocksReady: Promise<void> = new Promise<void>((resolve) => {
  resolveReady = resolve
})

export function markMocksReady(): void {
  resolveReady()
}

/** `failed` = a API simulada não pôde iniciar (ex.: página aberta por IP em http, sem service worker). */
export type MocksStatus = 'off' | 'starting' | 'ready' | 'failed'

let status: MocksStatus = 'off'
const listeners = new Set<() => void>()

export const mocksStatus = {
  get: (): MocksStatus => status,
  set(next: MocksStatus): void {
    status = next
    for (const listener of listeners) listener()
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
