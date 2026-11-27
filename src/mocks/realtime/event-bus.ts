import type { RealtimeEvent } from '@/contracts'

type Listener = (event: RealtimeEvent) => void

const listeners = new Set<Listener>()

/**
 * Barramento interno do mock: os services publicam, o handler do socket emite.
 * O app nunca o enxerga: eventos chegam à UI só pelo `socket.io-client`.
 */
export const eventBus = {
  publish(event: RealtimeEvent): void {
    for (const listener of listeners) listener(event)
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
