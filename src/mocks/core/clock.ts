/**
 * Relógio do mock. Usa `Date.now()` da página, então `page.clock` (Playwright) o controla.
 * Todo código do mock lê o tempo aqui, nunca direto de `Date`.
 */
export const clock = {
  now: (): number => Date.now(),
  iso: (): string => new Date(Date.now()).toISOString(),
}
