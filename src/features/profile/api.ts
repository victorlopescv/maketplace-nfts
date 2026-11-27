import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  ProfileSchema,
  type ChangePasswordBody,
  type Profile,
  type UpdateProfileBody,
} from '@/contracts'
import { http } from '@/shared/api/http'
import { parse } from '@/shared/api/parse'
import { useSession } from '@/shared/session/use-session'

export const profileKeys = {
  detail: (userId: string) => ['me', userId, 'profile'] as const,
}

async function getProfile(signal: AbortSignal): Promise<Profile> {
  const { data } = await http.get<unknown>('/me/profile', { signal })
  return parse(ProfileSchema, data)
}

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: profileKeys.detail(userId),
    queryFn: ({ signal }) => getProfile(signal),
    staleTime: 60_000,
  })

export function useProfile() {
  const session = useSession()
  return useQuery({ ...profileQuery(session?.userId ?? 'anon'), enabled: session !== null })
}

/**
 * Depois de mudar dados do usuário: o perfil vira a resposta da API e a consulta da sessão
 * (nome e avatar do header) é refeita. Alterações confirmadas permanecem após refresh.
 */
function useProfileMutation<Variables>(request: (variables: Variables) => Promise<Profile>) {
  const queryClient = useQueryClient()
  const session = useSession()
  const userId = session?.userId ?? 'anon'
  return useMutation({
    mutationFn: request,
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.detail(userId), profile)
      void queryClient.invalidateQueries({ queryKey: ['me', userId, 'session'] })
    },
  })
}

export function useUpdateProfile() {
  return useProfileMutation(async (body: UpdateProfileBody) => {
    const { data } = await http.patch<unknown>('/me/profile', body)
    return parse(ProfileSchema, data)
  })
}

/** `dataUrl: null` remove o avatar. */
export function useSetAvatar() {
  return useProfileMutation(async (dataUrl: string | null) => {
    const { data } = await http.put<unknown>('/me/avatar', { dataUrl })
    return parse(ProfileSchema, data)
  })
}

/** Troca de senha: não devolve perfil (204); o erro de senha atual vem no campo `currentPassword`. */
export function useChangePassword() {
  return useMutation({
    mutationFn: async (body: ChangePasswordBody): Promise<void> => {
      await http.post('/me/password', body)
    },
  })
}
