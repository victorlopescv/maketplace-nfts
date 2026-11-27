import { Link, useRouterState } from '@tanstack/react-router'
import { Fragment, type ComponentType } from 'react'

import { GroupIcon } from '@/components/icons/group-icon'
import { HeartIcon } from '@/components/icons/heart-icon'
import { HomeIcon } from '@/components/icons/home-icon'
import { ShopIcon } from '@/components/icons/shop-icon'
import { UserIcon } from '@/components/icons/user-icon'

import { useAuthPrompt } from '@/features/auth'
import { useCartCount } from '@/features/cart'
import { cn } from '@/lib/utils'
import { useSession } from '@/shared/session/use-session'

import { CartBadge } from './cart-badge'
import { cartAriaLabel } from './cart-label'

type Item = {
  label: string
  to: '/' | '/carrinho' | '/entrar'
  icon: ComponentType<{ className?: string }>
  /** Itens só com ícone (como no layout): o texto vira `aria-label`. */
  iconOnly?: boolean
  isActive: (pathname: string) => boolean
}

const ITEMS: readonly Item[] = [
  { label: 'Início', to: '/', icon: HomeIcon, iconOnly: true, isActive: (path) => path === '/' },
  {
    label: 'Carrinho',
    to: '/carrinho',
    icon: ShopIcon,
    iconOnly: true,
    isActive: (path) => path === '/carrinho',
  },
  {
    label: 'Conta',
    to: '/entrar',
    icon: UserIcon,
    iconOnly: true,
    isActive: (path) => path === '/entrar',
  },
]

const ITEM_CLASS =
  'relative flex min-h-16 w-full flex-col items-center justify-center gap-1 text-xs'

/** Recorte circular (raio 47 px) no centro do topo da barra. */
const NOTCH_MASK = 'radial-gradient(circle 47px at 50% 0, transparent 46px, #000 47px)'

/** Botão laranja central do layout. Sem ação nesta entrega (desabilitado, não simula nada). */
function CenterButton() {
  return (
    <button
      type="button"
      disabled
      aria-label="Menu (em breve)"
      title="Em breve"
      className="absolute top-0 left-1/2 z-10 grid size-16 -translate-x-1/2 -translate-y-1/2 cursor-not-allowed place-items-center rounded-full bg-linear-to-br from-orange/50 to-[#B97A45]/50 text-[#FFF4E8] shadow-lg "
    >
      <GroupIcon className="h-6 w-7" />
    </button>
  )
}

/** Favoritos: presente no layout, sem ação nesta entrega (não é link nem simula sucesso). */
function FavoritesItem() {
  return (
    <li className="flex-1">
      <button
        type="button"
        disabled
        aria-label="Favoritos (em breve)"
        title="Em breve"
        className={cn(ITEM_CLASS, 'cursor-not-allowed text-muted-foreground')}
      >
        <HeartIcon className="size-6" />
      </button>
    </li>
  )
}

/** Navegação inferior do mobile, só na home (como no frame). Escondida a partir de `lg`. */
export function MobileNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const cartCount = useCartCount()
  const session = useSession()
  const requestLogin = useAuthPrompt()

  // Como no layout: o menu inferior existe só na home.
  if (pathname !== '/') return null

  return (
    <nav
      aria-label="Navegação móvel"
      className="fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {/* Fundo da barra com recorte circular no centro, onde fica o botão laranja. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-t-3xl border-t border-border bg-card"
        style={{ maskImage: NOTCH_MASK, WebkitMaskImage: NOTCH_MASK }}
      />
      <CenterButton />
      <ul className="relative flex items-stretch justify-around">
        {ITEMS.map(({ label, to, icon: Icon, iconOnly, isActive }) => {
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
                    {iconOnly ? null : label}
                  </Link>
                ) : (
                  <button
                    type="button"
                    aria-label={label}
                    className={cn(ITEM_CLASS, 'text-muted-foreground')}
                    onClick={() => {
                      requestLogin()
                    }}
                  >
                    <Icon className="size-6" />
                    {iconOnly ? null : label}
                  </button>
                )}
              </li>
            )
          }
          const active = isActive(pathname)
          return (
            <Fragment key={to}>
              {/* Vão do botão central. */}
              {to === '/carrinho' ? <li aria-hidden="true" className="w-24 shrink-0" /> : null}
              <li className="flex-1">
                <Link
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  aria-label={
                    to === '/carrinho' ? cartAriaLabel(cartCount) : iconOnly ? label : undefined
                  }
                  className={cn(
                    ITEM_CLASS,
                    active ? 'font-bold text-orange' : 'text-muted-foreground',
                  )}
                >
                  <span className="relative">
                    <Icon className="size-6" />
                    {to === '/carrinho' ? <CartBadge count={cartCount} /> : null}
                  </span>
                  {iconOnly ? null : label}
                </Link>
              </li>
              {to === '/' ? <FavoritesItem /> : null}
            </Fragment>
          )
        })}
      </ul>
    </nav>
  )
}
