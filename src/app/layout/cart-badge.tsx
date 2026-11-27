import { Badge } from '@/components/ui/badge'

/** Selo numérico do carrinho (decorativo: o nome acessível vem de `cartAriaLabel`). */
export function CartBadge({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <Badge
      aria-hidden="true"
      className="absolute -top-0.5 -right-3 lg:top-2.5 lg:right-0.5 grid h-4 min-w-4 place-items-center bg-orange px-1 text-[11px] leading-none font-bold text-brown-dark"
    >
      {count > 99 ? '99+' : count}
    </Badge>
  )
}
