import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

/**
 * Skeleton do shadcn/ui adaptado: em vez do `animate-pulse` padrão, usa o shimmer do projeto
 * (`.skeleton` em `globals.css`, que respeita `prefers-reduced-motion`). Passe as MESMAS dimensões
 * do conteúdo final (`aspect-square`, `h-5 w-24`...) para não haver deslocamento de layout (CLS).
 */
function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden="true"
      data-slot="skeleton"
      className={cn('skeleton rounded-md', className)}
      {...props}
    />
  )
}

export { Skeleton }
