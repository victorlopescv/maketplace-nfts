import type { ReactNode } from 'react'

type EmptyStateProps = {
  title: string
  description?: string
  /** Ação de saída (ex.: "Limpar filtros"). */
  action?: ReactNode
}

/** Estado vazio de um bloco de dados (lista sem resultados, carrinho vazio...). */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-card p-8 text-center">
      <h2 className="text-base font-bold">{title}</h2>
      {description ? <p className="max-w-prose text-muted-foreground">{description}</p> : null}
      {action}
    </div>
  )
}
