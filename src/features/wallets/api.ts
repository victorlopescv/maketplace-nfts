import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  WalletListSchema,
  WalletSchema,
  type CreateWalletBody,
  type Wallet,
  type WalletInput,
  type WalletList,
} from '@/contracts'
import { http } from '@/shared/api/http'
import { parse } from '@/shared/api/parse'
import { useSession } from '@/shared/session/use-session'

export const walletKeys = {
  list: (userId: string) => ['me', userId, 'wallets'] as const,
}

async function getWallets(signal: AbortSignal): Promise<WalletList> {
  const { data } = await http.get<unknown>('/me/wallets', { signal })
  return parse(WalletListSchema, data)
}

export const walletsQuery = (userId: string) =>
  queryOptions({
    queryKey: walletKeys.list(userId),
    queryFn: ({ signal }) => getWallets(signal),
    staleTime: 60_000,
  })

export function useWallets() {
  const session = useSession()
  return useQuery({ ...walletsQuery(session?.userId ?? 'anon'), enabled: session !== null })
}

/** Conecta ou desconecta uma carteira (simulação). A recusa vem como `WALLET_REJECTED` (409). */
function useWalletConnection(action: 'connect' | 'disconnect') {
  const queryClient = useQueryClient()
  const session = useSession()
  const queryKey = walletKeys.list(session?.userId ?? 'anon')
  return useMutation({
    mutationFn: async (walletId: string): Promise<Wallet> => {
      const { data } = await http.post<unknown>(
        `/me/wallets/${encodeURIComponent(walletId)}/${action}`,
      )
      return parse(WalletSchema, data)
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<WalletList>(
        queryKey,
        (current) =>
          current && {
            items: current.items.map((wallet) => (wallet.id === updated.id ? updated : wallet)),
          },
      )
    },
  })
}

/** Cadastro e edição: a carteira devolvida pela API entra na lista em cache. */
function useWalletSave<Variables>(request: (variables: Variables) => Promise<Wallet>) {
  const queryClient = useQueryClient()
  const session = useSession()
  const queryKey = walletKeys.list(session?.userId ?? 'anon')
  return useMutation({
    mutationFn: request,
    onSuccess: (saved) => {
      queryClient.setQueryData<WalletList>(queryKey, (current) => {
        const others = (current?.items ?? []).filter((wallet) => wallet.id !== saved.id)
        return {
          items: [...others, saved].sort((a, b) =>
            a.role === b.role ? 0 : a.role === 'primary' ? -1 : 1,
          ),
        }
      })
    },
  })
}

export function useCreateWallet() {
  return useWalletSave(async (body: CreateWalletBody) => {
    const { data } = await http.post<unknown>('/me/wallets', body)
    return parse(WalletSchema, data)
  })
}

export function useUpdateWallet() {
  return useWalletSave(async ({ id, body }: { id: string; body: WalletInput }) => {
    const { data } = await http.patch<unknown>(`/me/wallets/${encodeURIComponent(id)}`, body)
    return parse(WalletSchema, data)
  })
}

export const useConnectWallet = () => useWalletConnection('connect')
export const useDisconnectWallet = () => useWalletConnection('disconnect')
