/**
 * Contadores efêmeros do mock (não persistem): quantas vezes cada regra de falha ou atraso
 * já disparou, e quantas requisições cada sessão fez. `reset()` os zera junto com o banco.
 */
import { createRng } from '../core/rng'

type RuntimeFailure = {
  method: string | undefined
  match: string
  status: number
  remaining: number
}

const failureHits = new Map<string, number>()
const delayHits = new Map<string, number>()
const sessionRequests = new Map<string, number>()
let injected: RuntimeFailure[] = []

let rng: (() => number) | null = null

export const runtime = {
  /** PRNG da latência: semeado uma vez por reset, então a sequência é reproduzível. */
  rng(seed: number): () => number {
    rng ??= createRng(seed)
    return rng
  },
  /** Soma 1 e devolve quantas vezes a chave já foi usada (incluindo esta). */
  hitFailure(key: string): number {
    const next = (failureHits.get(key) ?? 0) + 1
    failureHits.set(key, next)
    return next
  },
  hitDelay(key: string): number {
    const next = (delayHits.get(key) ?? 0) + 1
    delayHits.set(key, next)
    return next
  },
  hitSession(token: string): number {
    const next = (sessionRequests.get(token) ?? 0) + 1
    sessionRequests.set(token, next)
    return next
  },
  /** Falhas injetadas em tempo de execução por `/__mock/failures` (testes). */
  inject(rule: Omit<RuntimeFailure, 'remaining'> & { times: number }): void {
    injected.push({ ...rule, remaining: rule.times })
  },
  injected: (): RuntimeFailure[] => injected,
  clearInjected(): void {
    injected = []
  },
  reset(): void {
    failureHits.clear()
    delayHits.clear()
    sessionRequests.clear()
    injected = []
    rng = null
  },
}
