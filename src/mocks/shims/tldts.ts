/**
 * Substituto mínimo do `tldts` (aliasado em `vite.config.ts`).
 *
 * O MSW usa `tough-cookie` para um cookie jar, e este importa `getDomain` do `tldts`, que embute a
 * lista de sufixos públicos (~250 KB no bundle, 60% do chunk dos mocks). A API simulada autentica por
 * `Authorization: Bearer` e nunca usa cookies, então essa verificação não tem efeito aqui; baixá-la
 * só atrasaria o primeiro dado na tela (LCP).
 *
 * Limitação aceita: sem a lista, `getDomain` não reconhece sufixos públicos (ex.: `co.uk`), apenas
 * devolve o host. Se um dia o mock passar a usar cookies com `Domain=`, remova este alias.
 */
export function getDomain(host: string | null | undefined): string | null {
  const value = host?.trim().toLowerCase()
  return value === undefined || value === '' ? null : value
}
