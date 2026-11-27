import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

/** Campo do shadcn/ui adaptado: fundo marrom quente, borda de detalhe, foco laranja. */
function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn(
        'h-10 w-full min-w-0 rounded-md border border-input bg-brown-warm px-3 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-red-400',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
