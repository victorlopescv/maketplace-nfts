import { createFileRoute } from '@tanstack/react-router'

import { CheckoutPage } from '@/features/checkout'
import { pageHead } from '@/shared/lib/seo'

export const Route = createFileRoute('/_auth/pagamento')({
  head: () => pageHead({ title: 'Pagamento', noindex: true }),
  component: CheckoutPage,
})
