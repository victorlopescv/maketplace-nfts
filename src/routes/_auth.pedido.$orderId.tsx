import { createFileRoute } from '@tanstack/react-router'

import { OrderPage } from '@/features/orders'
import { pageHead } from '@/shared/lib/seo'

export const Route = createFileRoute('/_auth/pedido/$orderId')({
  head: () => pageHead({ title: 'Pedido', noindex: true }),
  component: function OrderRoute() {
    const { orderId } = Route.useParams()
    return <OrderPage orderId={orderId} />
  },
})
