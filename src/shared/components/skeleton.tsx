import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

/**
 * Bloco de carregamento com shimmer. Passe as MESMAS dimensões do conteúdo final
 * (`aspect-square`, `h-5 w-24`...) para não haver deslocamento de layout (CLS).
 */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div aria-hidden="true" className={cn('skeleton rounded-md', className)} {...props} />
}
