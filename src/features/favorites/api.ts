import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { FavoritesSchema, type Favorites } from '@/contracts'
import { http } from '@/shared/api/http'
import { parse } from '@/shared/api/parse'
import { useSession } from '@/shared/session/use-session'

/** Privado: sempre sob `['me', userId, ...]` (o logout, o login e a expiração os zeram). */
export const favoriteKeys = {
  list: (userId: string) => ['me', userId, 'favorites'] as const,
}

async function getFavorites(signal: AbortSignal): Promise<Favorites> {
  const { data } = await http.get<unknown>('/me/favorites', { signal })
  return parse(FavoritesSchema, data)
}

async function setFavorite(nftId: string, favorite: boolean): Promise<Favorites> {
  const path = `/me/favorites/${encodeURIComponent(nftId)}`
  const { data } = favorite ? await http.put<unknown>(path) : await http.delete<unknown>(path)
  return parse(FavoritesSchema, data)
}

export type FavoriteState = {
  authenticated: boolean
  isFavorite: boolean
  /** Mutation em andamento: o botão fica desabilitado (sem toque duplo). */
  isPending: boolean
  toggle: () => void
}

/**
 * Favorito de um NFT, com atualização OTIMISTA: o coração muda na hora; se a API falhar,
 * volta ao estado anterior (rollback) e avisa; ao terminar (sucesso ou erro), refaz a consulta
 * para ficar igual ao servidor.
 */
export function useFavorite(nftId: string): FavoriteState {
  const session = useSession()
  const queryClient = useQueryClient()
  const queryKey = favoriteKeys.list(session?.userId ?? 'anon')

  const list = useQuery({
    queryKey,
    queryFn: ({ signal }) => getFavorites(signal),
    enabled: session !== null,
    staleTime: 60_000,
  })
  const isFavorite = list.data?.nftIds.includes(nftId) ?? false

  const mutation = useMutation({
    mutationFn: (favorite: boolean) => setFavorite(nftId, favorite),
    onMutate: async (favorite) => {
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<Favorites>(queryKey)
      queryClient.setQueryData<Favorites>(queryKey, (current) => {
        const others = (current?.nftIds ?? []).filter((id) => id !== nftId)
        return { nftIds: favorite ? [...others, nftId] : others }
      })
      return { previous }
    },
    onError: (_error, _favorite, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous)
      toast.error('Não foi possível atualizar seus favoritos. Tente de novo.')
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  })

  return {
    authenticated: session !== null,
    isFavorite,
    isPending: mutation.isPending,
    toggle: () => {
      mutation.mutate(!isFavorite)
    },
  }
}
