import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

/** Largura e respiro padrão do conteúdo (1200 px no desktop). Header, footer e páginas o usam. */
export const CONTAINER_CLASS = 'mx-auto w-full max-w-[1200px] px-4 lg:px-0'

export function PageContainer({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn(CONTAINER_CLASS, className)} {...props} />
}
