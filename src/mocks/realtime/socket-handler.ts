import { toSocketIo } from '@mswjs/socket.io-binding'
import { ws } from 'msw'

import type { NftUpdatedEvent, RealtimeEvent } from '@/contracts'

import { clock } from '../core/clock'
import { db, nextId, whenReady } from '../db/database'
import { eventBus } from './event-bus'

// Mesma origem do app (dev 5173, preview 4173, deploy). O MSW remove o prefixo `/socket.io/`
// da URL do cliente antes de comparar: o link aponta para a ORIGEM, sem o caminho.
export const socketLink = ws.link(location.origin.replace(/^http/, 'ws'))

type Connection = Parameters<Parameters<typeof socketLink.addEventListener<'connection'>>[1]>[0]

type Client = {
  connection: Connection
  io: ReturnType<typeof toSocketIo>
  /** Dono da sessão (do `auth` do handshake); `null` = visitante. */
  userId: string | null
}

const clients = new Set<Client>()
let lastEvent: RealtimeEvent | null = null
let lastNftEvent: NftUpdatedEvent | null = null

/** Evento público vai a todos; evento privado (`userId`) só ao dono. Sessão anterior nunca recebe. */
function deliver(event: RealtimeEvent): void {
  for (const client of clients) {
    if (event.userId !== undefined && event.userId !== client.userId) continue
    client.io.client.emit(event.type, event)
  }
}

eventBus.subscribe((event) => {
  lastEvent = event
  if (event.type === 'nft.updated') lastNftEvent = event
  deliver(event)
})

/** `auth` do handshake chega no pacote CONNECT cru do Socket.IO: `40{"token":"..."}`. */
function tokenFromConnectPacket(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const match = /^40(\{.*\})?$/.exec(raw)
  if (!match?.[1]) return null
  try {
    const parsed: unknown = JSON.parse(match[1])
    if (typeof parsed === 'object' && parsed !== null && 'token' in parsed) {
      return typeof parsed.token === 'string' ? parsed.token : null
    }
  } catch {
    // pacote inválido: trata como visitante
  }
  return null
}

async function userIdForToken(token: string): Promise<string | null> {
  await whenReady()
  const session = db().sessions[token]
  return session && session.expiresAt > clock.now() ? session.userId : null
}

export const socketHandler = socketLink.addEventListener('connection', (connection) => {
  const client: Client = { connection, io: toSocketIo(connection), userId: null }
  clients.add(client)
  connection.client.addEventListener('message', (event) => {
    const token = tokenFromConnectPacket(event.data)
    if (token === null) return
    void userIdForToken(token).then((userId) => {
      client.userId = userId
    })
  })
  connection.client.addEventListener('close', () => {
    clients.delete(client)
  })
})

/** Controle de teste: conexões abertas e o dono de cada uma (`null` = visitante). */
export function connectionsView(): { total: number; userIds: (string | null)[] } {
  return { total: clients.size, userIds: [...clients].map((client) => client.userId) }
}

/** Controle de teste: derruba todas as conexões (o cliente reconecta sozinho). */
export function dropConnections(): number {
  const count = clients.size
  for (const client of [...clients]) client.connection.client.close()
  return count
}

/** Controle de teste: reenvia o último evento (mesmo `eventId`): o cliente deve ignorar. */
export function emitDuplicateOfLast(): boolean {
  if (!lastEvent) return false
  deliver(lastEvent)
  return true
}

/**
 * Controle de teste: envia um `nft.updated` ANTIGO (versão menor, preço absurdo) com outro
 * `eventId`: o cliente não pode regredir o estado mais recente.
 */
export function emitStaleNftEvent(): boolean {
  if (!lastNftEvent) return false
  deliver({
    ...lastNftEvent,
    eventId: nextId('evt-stale'),
    version: Math.max(0, lastNftEvent.version - 1),
    data: { ...lastNftEvent.data, price: '0.01' },
  })
  return true
}
