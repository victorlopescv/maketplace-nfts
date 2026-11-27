import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'

import { OpenAuthDialog } from '@/features/auth'
import { pageHead } from '@/shared/lib/seo'
import { safeRedirect } from '@/shared/lib/safe-redirect'
import { sessionStore } from '@/shared/session/session-store'

const searchSchema = z.object({ redirect: z.string().optional().catch(undefined) })

/** Atalho de URL: abre o modal já na aba "Criar conta". */
export const Route = createFileRoute('/cadastro')({
  validateSearch: searchSchema,
  beforeLoad: ({ search }) => {
    if (sessionStore.getToken()) throw redirect({ href: safeRedirect(search.redirect) })
  },
  head: () => pageHead({ title: 'Criar conta', noindex: true }),
  component: function RegisterRoute() {
    const search = Route.useSearch()
    return <OpenAuthDialog mode="register" redirect={search.redirect} expired={false} />
  },
})
