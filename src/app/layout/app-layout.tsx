import { HeadContent, Outlet } from '@tanstack/react-router'

import { Toaster } from '@/components/ui/sonner'
import { RealtimeSync } from '@/shared/realtime/realtime-sync'
import { AuthDialogHost } from '@/features/auth'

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
        <main id="conteudo" tabIndex={-1} className="flex-1 pb-24 outline-none lg:pb-0">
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
