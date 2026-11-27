import { createFileRoute } from '@tanstack/react-router'

import { CartPage } from '@/features/cart'
import { pageHead } from '@/shared/lib/seo'

export const Route = createFileRoute('/carrinho')({
  head: () => pageHead({ title: 'Carrinho', noindex: true }),
  component: CartPage,
})
