import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'

import {
  CurrentSessionSchema,
  SessionSchema,
  type CurrentSession,
  type LoginBody,
  type RegisterBody,
  type Session,
} from '@/contracts'
import { mergeGuestCart } from '@/features/cart'
import { http } from '@/shared/api/http'
import { parse } from '@/shared/api/parse'
import { clearPrivateCache } from '@/shared/api/private-cache'
import { sessionStore } from '@/shared/session/session-store'
import { useSession } from '@/shared/session/use-session'

/** Dados privados sempre sob `['me', userId, ...]`: o logout, o login e a expiração os zeram (`clearPrivateCache`). */
export const authKeys = {
  session: (userId: string) => ['me', userId, 'session'] as const,
}

async function authenticate(
  path: '/auth/login' | '/auth/register',
  body: LoginBody | RegisterBody,
) {
  const { data } = await http.post<unknown>(path, body)
  return parse(SessionSchema, data)
}

/**
 * Fecha a entrada: guarda a sessão, zera o cache privado (nada do visitante ou de outro usuário
 * sobra) e junta o carrinho do visitante ao do usuário. Falha na junção não derruba o login.
 */
function useFinishSignIn() {
  const queryClient = useQueryClient()
  return async (session: Session): Promise<void> => {
    sessionStore.set({
      token: session.token,
      userId: session.user.id,
      expiresAt: session.expiresAt,
    })
    clearPrivateCache(queryClient)
    await mergeGuestCart().catch(() => undefined)
    void queryClient.invalidateQueries({ queryKey: ['cart'] }) // já com os itens do visitante
  }
}

export function useLogin() {
  const finish = useFinishSignIn()
  return useMutation({
    mutationFn: (body: LoginBody) => authenticate('/auth/login', body),
    onSuccess: finish,
  })
}

export function useRegister() {
  const finish = useFinishSignIn()
  return useMutation({
    mutationFn: (body: RegisterBody) => authenticate('/auth/register', body),
    onSuccess: finish,
  })
}

/** Usuário da sessão atual. Também valida o token guardado (401 → a sessão expira). */
export function useCurrentUser(): CurrentSession | undefined {
  const session = useSession()
  const query = useQuery({
    queryKey: authKeys.session(session?.userId ?? 'anon'),
    queryFn: async ({ signal }): Promise<CurrentSession> => {
      const { data } = await http.get<unknown>('/auth/session', { signal })
      return parse(CurrentSessionSchema, data)
    },
    enabled: session !== null,
    staleTime: 60_000,
  })
  return session ? query.data : undefined
}

/**
 * Sair: avisa o servidor (se falhar, sai igual), apaga a sessão e TODO o cache privado.
 * O cliente de socket reage à sessão (F4): desconecta e reconecta como visitante.
 */
export function useLogout() {
  const queryClient = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: async (): Promise<void> => {
      await http.post('/auth/logout').catch(() => undefined)
    },
    onSettled: () => {
      sessionStore.clear()
      clearPrivateCache(queryClient)
      void router.navigate({ to: '/' })
    },
  })
}
