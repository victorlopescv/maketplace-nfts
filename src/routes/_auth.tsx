import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

import { sessionStore } from '@/shared/session/session-store'

/**
 * Guarda das rotas privadas (pagamento, pedido, conta): sem sessão, vai para o login e volta
 * para o destino depois (`redirect`). A sessão expirada no meio do fluxo é tratada à parte
 * (SessionSync), preservando o contexto.
 */
export const Route = createFileRoute('/_auth')({
  beforeLoad: ({ location }) => {
    if (!sessionStore.getToken()) {
      throw redirect({ to: '/entrar', search: { redirect: location.href } })
    }
  },
  component: Outlet,
})
