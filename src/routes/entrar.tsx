import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'

import { OpenAuthDialog } from '@/features/auth'
import { pageHead } from '@/shared/lib/seo'
import { safeRedirect } from '@/shared/lib/safe-redirect'
import { sessionStore } from '@/shared/session/session-store'

const searchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
  expired: z.boolean().optional().catch(undefined),
})

/**
 * `/entrar` é um atalho de URL: o login é um MODAL. A rota leva ao destino (ou ao início) e
 * abre o modal sobre ele. Já autenticado, vai direto ao destino.
 */
export const Route = createFileRoute('/entrar')({
  validateSearch: searchSchema,
  beforeLoad: ({ search }) => {
    if (sessionStore.getToken()) throw redirect({ href: safeRedirect(search.redirect) })
  },
  head: () => pageHead({ title: 'Entrar', noindex: true }),
  component: function LoginRoute() {
    const search = Route.useSearch()
    return (
      <OpenAuthDialog mode="login" redirect={search.redirect} expired={search.expired === true} />
    )
  },
})
