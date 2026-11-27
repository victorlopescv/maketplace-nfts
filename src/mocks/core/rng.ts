/** PRNG determinístico (mulberry32). O mock nunca usa `Math.random()` (determinismo, §6 do enunciado). */
export function createRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Inteiro em [min, max]. */
export function randomInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1))
}

/** Item determinístico de uma lista não vazia. */
export function pick<T>(rng: () => number, items: readonly [T, ...T[]]): T {
  const index = Math.floor(rng() * items.length)
  return items[index] ?? items[0]
}
