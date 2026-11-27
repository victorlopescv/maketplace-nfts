/**
 * Alvo de redirecionamento vindo da URL (`?redirect=`): só caminhos internos. Qualquer outra
 * coisa (outro domínio, `//host`, `javascript:`, barra invertida) cai na página inicial.
 * Evita "open redirect" depois do login.
 */
export function safeRedirect(target: string | undefined, fallback = '/'): string {
  if (!target) return fallback
  if (!target.startsWith('/') || target.startsWith('//') || target.includes('\\')) return fallback
  try {
    // Base fixa: se o resultado sair dela, o alvo não era um caminho interno.
    const parsed = new URL(target, 'https://kurio.invalid')
    if (parsed.origin !== 'https://kurio.invalid') return fallback
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return fallback
  }
}
