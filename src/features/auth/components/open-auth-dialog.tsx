import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'

import { safeRedirect } from '@/shared/lib/safe-redirect'

import { authDialog, type AuthMode } from '../auth-dialog-store'

/** Rotas que exigem sessão: depois do modal fechar sem login, o usuário não pode ficar nelas. */
const PRIVATE_PREFIXES = ['/pagamento', '/pedido', '/conta']

type OpenAuthDialogProps = {
  mode: AuthMode
  redirect: string | undefined
  expired: boolean
}

/**
 * Atalho de URL no DESKTOP: `/entrar` e `/cadastro` abrem o modal sobre a página de destino
 * (ou sobre o início, se o destino for privado) em vez de mostrar uma página de login.
 */
export function OpenAuthDialog({ mode, redirect, expired }: OpenAuthDialogProps) {
  const router = useRouter()

  useEffect(() => {
    const target = safeRedirect(redirect)
    const isPrivate = PRIVATE_PREFIXES.some((prefix) => target.startsWith(prefix))
    router.history.replace(isPrivate ? '/' : target)
    authDialog.open({ mode, redirect, expired })
  }, [router, mode, redirect, expired])

  return null
}
