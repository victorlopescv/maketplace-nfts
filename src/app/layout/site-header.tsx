import { Link, useRouterState } from '@tanstack/react-router'

import { CartIcon } from '@/components/icons/cart-icon'
import { LoginIcon } from '@/components/icons/login-icon'
import { SearchIcon } from '@/components/icons/search-icon'
import { Button } from '@/components/ui/button'
import { useAuthPrompt, useCurrentUser } from '@/features/auth'
import { useCartCount } from '@/features/cart'
import { cn } from '@/lib/utils'
import { useSession } from '@/shared/session/use-session'

import { CartBadge } from './cart-badge'
import { cartAriaLabel } from './cart-label'
import { ComingSoon } from '@/shared/components/coming-soon'
import { CONTAINER_CLASS } from '@/shared/components/page-container'
import { UserMenu } from './user-menu'

type NavEntry = {
  label: string
  /** Sem `to` = página fora do escopo (renderiza "em breve"). */
  to?: '/'
  hash?: string
  isActive?: (pathname: string) => boolean
  current?: 'page' | 'true'
}

const MARKET_PREFIXES = ['/nft', '/carrinho', '/pagamento', '/pedido']

const NAV: readonly NavEntry[] = [
  { label: 'Início', to: '/', isActive: (path) => path === '/', current: 'page' },
  {
    label: 'Mercado',
    to: '/',
    hash: 'catalogo',
    isActive: (path) => MARKET_PREFIXES.some((prefix) => path.startsWith(prefix)),
    current: 'true',
  },
  { label: 'Criadores' },
  { label: 'Aprenda' },
]

const NAV_ITEM_CLASS =
  'inline-flex h-16 items-center border-b-2 border-transparent px-0 text-base transition-colors'

function NavItem({ entry, pathname }: { entry: NavEntry; pathname: string }) {
  if (!entry.to) {
    return (
      <li className={NAV_ITEM_CLASS}>
        <ComingSoon>{entry.label}</ComingSoon>
      </li>
    )
  }
  const active = entry.isActive?.(pathname) ?? false
  return (
    <li>
      <Link
        to={entry.to}
        {...(entry.hash ? { hash: entry.hash } : {})}
        aria-current={active ? entry.current : undefined}
        className={cn(
          NAV_ITEM_CLASS,
          active ? 'border-orange font-bold text-orange' : 'hover:text-orange',
        )}
      >
        {entry.label}
      </Link>
    </li>
  )
}

/**
 * Cabeçalho do site (landmark `banner`). Vive na rota raiz: toda página o herda.
 * Desktop: logo, navegação, busca, carrinho e login. Mobile: oculto (busca no catálogo, `MobileNav` na home, voltar nas internas).
 */
export function SiteHeader() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const cartCount = useCartCount()
  const session = useSession()
  const current = useCurrentUser()
  const requestLogin = useAuthPrompt()

  return (
    <header className="sticky top-0 z-40 hidden border-b border-border bg-background/95 backdrop-blur lg:block">
      <div className={cn(CONTAINER_CLASS, 'flex h-16 items-center justify-between gap-6')}>
        <Link
          to="/"
          aria-label="Kurio, página inicial"
          className="text-sm font-bold tracking-[0.2em] lg:w-24"
        >
          KURIO
        </Link>

        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex items-center gap-10">
            {NAV.map((entry) => (
              <NavItem key={entry.label} entry={entry} pathname={pathname} />
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-7 lg:w-auto lg:min-w-24 lg:justify-end">
          <Button asChild variant="ghost" size="icon" className="hover:text-orange">
            <Link to="/" hash="busca" aria-label="Buscar NFTs">
              <SearchIcon className="size-5" />
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="relative hidden hover:text-orange lg:inline-flex"
          >
            <Link to="/carrinho" aria-label={cartAriaLabel(cartCount)}>
              <CartIcon className="size-6" />
              <CartBadge count={cartCount} />
            </Link>
          </Button>
          {session ? (
            <UserMenu
              name={current?.user.displayName ?? 'Minha conta'}
              avatarUrl={current?.user.avatarUrl ?? null}
            />
          ) : (
            <Button
              className="hidden text-base text-[#140D0A] lg:inline-flex"
              onClick={() => {
                requestLogin()
              }}
            >
              <LoginIcon className="size-5" />
              Entrar
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}
