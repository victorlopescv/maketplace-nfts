import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext } from '@tanstack/react-router'

import { AppLayout } from '@/app/layout/app-layout'
import { pageHead, SITE_NAME } from '@/shared/lib/seo'

export interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  // Valores padrão do site; cada rota sobrescreve o que muda (o último vence).
  head: () => ({
    meta: [
      ...pageHead().meta,
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: SITE_NAME },
      { property: 'og:locale', content: 'pt_BR' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: AppLayout,
})
