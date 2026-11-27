import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'

import { useAuthPrompt, useCurrentUser } from '@/features/auth'
import { clearPrivateCache } from '@/shared/api/private-cache'
import { sessionStore } from '@/shared/session/session-store'

/**
 * Mantém a sessão honesta:
 * - ao abrir o app com um token guardado, valida no servidor (token vencido → expira);
 * - quando QUALQUER chamada recebe 401 com token, a sessão expira num lugar só: limpa o
 *   cache privado e pede o login de novo (modal no desktop, página no mobile) com `redirect`
 *   para voltar de onde parou.
 */
export function SessionSync() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const requestLogin = useAuthPrompt()
  useCurrentUser()

  useEffect(
    () =>
      sessionStore.onExpired(() => {
        clearPrivateCache(queryClient)
        const { href, pathname } = router.state.location
        if (pathname === '/entrar' || pathname === '/cadastro') return
        requestLogin({ redirect: href, expired: true })
      }),
    [router, queryClient, requestLogin],
  )

  return null
}
