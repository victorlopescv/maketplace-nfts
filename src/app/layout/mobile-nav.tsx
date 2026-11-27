import { Link, useRouterState } from '@tanstack/react-router'
import { Home, ShoppingCart, User, type LucideIcon } from 'lucide-react'

import { useAuthPrompt } from '@/features/auth'
import { useCartCount } from '@/features/cart'
import { cn } from '@/lib/utils'
import { useSession } from '@/shared/session/use-session'

import { CartBadge } from './cart-badge'
import { cartAriaLabel } from './cart-label'

type Item = {
  label: string
  to: '/' | '/carrinho' | '/entrar'
  icon: LucideIcon
  isActive: (pathname: string) => boolean
}

const ITEMS: readonly Item[] = [
  { label: 'Início', to: '/', icon: Home, isActive: (path) => path === '/' },
  {
    label: 'Carrinho',
    to: '/carrinho',
    icon: ShoppingCart,
    isActive: (path) => path === '/carrinho',
  },
  { label: 'Conta', to: '/entrar', icon: User, isActive: (path) => path === '/entrar' },
]

const ITEM_CLASS =
  'relative flex min-h-16 w-full flex-col items-center justify-center gap-1 text-xs'

/** Navegação inferior do mobile (como no frame). Escondida a partir de `lg`. */
export function MobileNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const cartCount = useCartCount()
  const session = useSession()
  const requestLogin = useAuthPrompt()

  return (
    <nav
      aria-label="Navegação móvel"
      className="fixed inset-x-0 bottom-0 z-40 rounded-t-3xl border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="flex items-stretch justify-around">
        {ITEMS.map(({ label, to, icon: Icon, isActive }) => {
          // "Conta": visitante abre o modal de login; logado vai para o perfil (o "Sair" fica lá).
          if (to === '/entrar') {
            const inAccount = pathname.startsWith('/conta')
            return (
              <li key={to} className="flex-1">
                {session ? (
                  <Link
                    to="/conta/perfil"
                    aria-label="Minha conta"
                    aria-current={inAccount ? 'page' : undefined}
                    className={cn(
                      ITEM_CLASS,
                      inAccount ? 'font-bold text-orange' : 'text-muted-foreground',
                    )}
                  >
                    <Icon className="size-6" />
                    {label}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={cn(ITEM_CLASS, 'text-muted-foreground')}
                    onClick={() => {
                      requestLogin()
                    }}
                  >
                    <Icon className="size-6" />
                    {label}
                  </button>
                )}
              </li>
            )
          }
          const active = isActive(pathname)
          return (
            <li key={to} className="flex-1">
              <Link
                to={to}
                aria-current={active ? 'page' : undefined}
                aria-label={to === '/carrinho' ? cartAriaLabel(cartCount) : undefined}
                className={cn(
                  ITEM_CLASS,
                  active ? 'font-bold text-orange' : 'text-muted-foreground',
                )}
              >
                <span className="relative">
                  <Icon className="size-6" />
                  {to === '/carrinho' ? <CartBadge count={cartCount} /> : null}
                </span>
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
