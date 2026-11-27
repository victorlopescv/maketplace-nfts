import { createFileRoute } from '@tanstack/react-router'

import { WalletsPage } from '@/features/wallets'
import { pageHead } from '@/shared/lib/seo'

export const Route = createFileRoute('/_auth/conta/carteiras')({
  head: () => pageHead({ title: 'Carteiras', noindex: true }),
  component: WalletsPage,
})
