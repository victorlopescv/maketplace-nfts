import type { RealtimeEvent } from '@/contracts'

/**
 * Guarda de eventos em tempo real (enunciado §7): tolera duplicatas e eventos antigos.
 * - descarta `eventId` já visto (duplicata; memória limitada às últimas `maxSeen` entradas);
 * - descarta evento com `version` ≤ à última aceita do mesmo recurso (antigo ou repetido).
 */
export function createEventGuard(maxSeen = 500) {
  const seen = new Set<string>()
  const versions = new Map<string, number>()

  return {
    accept(event: RealtimeEvent): boolean {
      const resource = `${event.resource.type}:${event.resource.id}`
      if (seen.has(event.eventId)) return false
      if (event.version <= (versions.get(resource) ?? -1)) return false

      seen.add(event.eventId)
      if (seen.size > maxSeen) {
        const oldest = seen.values().next()
        if (!oldest.done) seen.delete(oldest.value)
      }
      versions.set(resource, event.version)
      return true
    },
    /** Nova sessão = nova guarda (nada do usuário anterior sobrevive). */
    reset(): void {
      seen.clear()
      versions.clear()
    },
  }
}
