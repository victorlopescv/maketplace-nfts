import type { Socket } from 'socket.io-client'

import { env } from '@/app/env'
import { mocksReady } from '@/shared/api/mocks-ready'

/**
 * Cria o socket de UMA sessão (token ou visitante). Não conecta sozinho: quem chama faz `connect()`.
 * Só WebSocket (o binding do MSW não intercepta polling HTTP).
 *
 * `socket.io-client` é importado DEPOIS de `mocksReady` por precaução: o MSW troca
 * `globalThis.WebSocket` em `worker.start()`, e o socket deve nascer depois dessa troca.
 * (Também tira ~30 KB do bundle inicial.)
 */
export async function createSocket(token: string | null): Promise<Socket> {
  await mocksReady
  const { io } = await import('socket.io-client')
  return io(env.socketUrl || undefined, {
    path: '/socket.io',
    transports: ['websocket'],
    auth: token ? { token } : {},
    autoConnect: false,
  })
}
