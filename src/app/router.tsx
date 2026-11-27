import { createRouter } from '@tanstack/react-router'

import { RouteError } from '@/app/layout/route-error'
import { routeTree } from '@/routeTree.gen'
import { NotFoundState } from '@/shared/components/not-found-state'

import { queryClient } from './query-client'

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  // Rota inexistente e erro de loader: sempre uma tela do app (nunca a tela padrão do Router).
  defaultNotFoundComponent: () => <NotFoundState />,
  defaultErrorComponent: RouteError,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
