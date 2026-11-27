import { HeadContent, Outlet, useRouterState } from '@tanstack/react-router'

import { cn } from '@/lib/utils'
import { Toaster } from '@/components/ui/sonner'
import { RealtimeSync } from '@/shared/realtime/realtime-sync'
import { AuthDialogHost } from '@/features/auth'

import { MobileBackBar } from './mobile-back-bar'
import { MobileNav } from './mobile-nav'
import { MocksNotice } from './mocks-notice'
import { SessionSync } from './session-sync'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'

/**
 * Template de TODAS as páginas (rota raiz): cabeçalho, conteúdo e rodapé.
 * A página só entrega o conteúdo (`<Outlet />`) e o seu `head` (title, description).
 */
export function AppLayout() {
  const isHome = useRouterState({ select: (state) => state.location.pathname === '/' })
  return (
    <>
      <HeadContent />
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 font-bold text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Ir para o conteúdo
      </a>
      <div className="flex min-h-dvh flex-col">
        <MocksNotice />
        <SiteHeader />
        <MobileBackBar />
        <main
          id="conteudo"
          tabIndex={-1}
          className={cn('flex-1 outline-none', isHome && 'pb-24 lg:pb-0')}
        >
          <Outlet />
        </main>
        <SiteFooter />
      </div>
      <MobileNav />
      <SessionSync />
      <RealtimeSync />
      <AuthDialogHost />
      <Toaster />
    </>
  )
}
