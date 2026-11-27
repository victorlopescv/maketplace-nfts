import { Link, Outlet } from '@tanstack/react-router'
import { LogOut } from 'lucide-react'

import { useLogout } from '@/features/auth'
import { cn } from '@/lib/utils'
import { ComingSoon } from '@/shared/components/coming-soon'
import { PageContainer } from '@/shared/components/page-container'

const LINK_CLASS =
  'flex min-h-11 items-center whitespace-nowrap rounded-md border-l-2 border-transparent px-3 hover:text-orange'
const ACTIVE = 'border-orange bg-brown-warm font-bold text-orange'

const SOON = ['Atividade', 'Lista de interesse', 'Ofertas', 'Arquivos baixados', 'Suporte'] as const

/**
 * Layout da conta ("Meu perfil"): menu lateral no desktop e linha rolável no mobile, com as
 * páginas que existem (Dados do perfil, Carteiras) e as fora do escopo marcadas "em breve".
 */
export function AccountLayout() {
  const logout = useLogout()
  return (
    <PageContainer className="grid gap-6 py-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:py-10">
      <nav aria-label="Minha conta" className="h-fit rounded-2xl bg-card p-3">
        <p className="mb-2 hidden px-3 text-base font-bold lg:block">Meu perfil</p>
        <ul className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
          <li>
            <Link
              to="/conta/perfil"
              className={LINK_CLASS}
              activeProps={{ className: cn(LINK_CLASS, ACTIVE), 'aria-current': 'page' }}
            >
              Dados do perfil
            </Link>
          </li>
          <li>
            <Link
              to="/conta/carteiras"
              className={LINK_CLASS}
              activeProps={{ className: cn(LINK_CLASS, ACTIVE), 'aria-current': 'page' }}
            >
              Carteiras
            </Link>
          </li>
          {SOON.map((label) => (
            <li key={label} className="hidden px-3 py-2 lg:block">
              <ComingSoon>{label}</ComingSoon>
            </li>
          ))}
          <li className="lg:mt-2 lg:border-t lg:border-border lg:pt-2">
            <button
              type="button"
              className={cn(LINK_CLASS, 'w-full font-bold text-orange')}
              onClick={() => {
                logout.mutate()
              }}
            >
              <LogOut className="mr-2 size-4" />
              Sair
            </button>
          </li>
        </ul>
      </nav>
      <section aria-label="Conteúdo da conta" className="min-w-0 rounded-2xl bg-card p-5 lg:p-8">
        <Outlet />
      </section>
    </PageContainer>
  )
}
