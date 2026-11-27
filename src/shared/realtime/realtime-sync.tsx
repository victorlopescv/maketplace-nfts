import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { RealtimeEventSchema } from '@/contracts'
import { useSession } from '@/shared/session/use-session'

import { applyEvent, reconcileAfterReconnect } from './apply-event'
import { createEventGuard } from './event-guard'
import { createSocket } from './socket'

/**
 * Cliente de tempo real (Socket.IO). UM socket por sessão: login, logout ou troca de usuário
 * desconectam o anterior (listeners incluídos) e abrem outro. Cada evento é validado (zod),
 * confere o `userId` da sessão, passa pela guarda (duplicata/antigo) e só então altera o cache.
 * Ao reconectar, reconcilia os recursos ativos com a REST.
 */
export function RealtimeSync() {
  const queryClient = useQueryClient()
  const session = useSession()
  const token = session?.token ?? null
  const userId = session?.userId ?? null

  useEffect(() => {
    let active = true
    let cleanup = (): void => undefined
    const guard = createEventGuard()

    void createSocket(token).then((socket) => {
      if (!active) return // a sessão mudou antes de o socket nascer
      let lostConnection = false

      const onEvent = (payload: unknown): void => {
        if (!active) return
        const parsed = RealtimeEventSchema.safeParse(payload)
        if (!parsed.success) return
        const event = parsed.data
        // Evento privado de outra sessão/usuário nunca altera estes dados.
        if (event.userId !== undefined && event.userId !== userId) return
        if (!guard.accept(event)) return
        applyEvent(queryClient, event, userId)
      }

      socket.on('nft.updated', onEvent)
      socket.on('order.updated', onEvent)
      socket.on('disconnect', () => {
        lostConnection = true
      })
      socket.on('connect', () => {
        if (!lostConnection) return
        lostConnection = false
        reconcileAfterReconnect(queryClient, userId)
      })
      socket.connect()

      cleanup = () => {
        socket.removeAllListeners()
        socket.disconnect()
        guard.reset()
      }
    })

    return () => {
      active = false
      cleanup()
    }
  }, [token, userId, queryClient])

  return null
}
