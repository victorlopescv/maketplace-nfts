import type { ReactNode } from 'react'

/**
 * Item de navegação de página fora do escopo da entrega. Não é link (não simula sucesso):
 * texto esmaecido, com "em breve" para leitores de tela e dica visual.
 */
export function ComingSoon({ children }: { children: ReactNode }) {
  return (
    <span title="Em breve" className="cursor-not-allowed text-muted-foreground/70">
      {children}
      <span className="sr-only"> (em breve)</span>
    </span>
  )
}
