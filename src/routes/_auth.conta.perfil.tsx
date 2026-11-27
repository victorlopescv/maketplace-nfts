import { createFileRoute } from '@tanstack/react-router'

import { ProfilePage } from '@/features/profile'
import { pageHead } from '@/shared/lib/seo'

export const Route = createFileRoute('/_auth/conta/perfil')({
  head: () => pageHead({ title: 'Meu perfil', noindex: true }),
  component: ProfilePage,
})
