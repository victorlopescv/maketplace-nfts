import { createFileRoute } from '@tanstack/react-router'

import { AccountLayout } from '@/features/account'

// Layout da conta (menu lateral). Rota privada: o guarda `_auth` já exige sessão.
export const Route = createFileRoute('/_auth/conta')({
  component: AccountLayout,
})
