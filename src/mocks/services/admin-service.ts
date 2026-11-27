import type { Nft } from '@/contracts'

import { clock } from '../core/clock'
import { fail } from '../core/errors'
import { commit, db, nextId } from '../db/database'
import { eventBus } from '../realtime/event-bus'

/** Publica `nft.updated` com a versão atual do NFT (REST e evento saem do mesmo estado). */
export function publishNftUpdated(nft: Nft): void {
  eventBus.publish({
    eventId: nextId('evt'),
    type: 'nft.updated',
    resource: { type: 'nft', id: nft.id },
    version: nft.version,
    occurredAt: clock.iso(),
    data: {
      price: nft.price,
      editions: nft.editions.map((edition) => ({ id: edition.id, available: edition.available })),
    },
  })
}

export type NftPatch = { price?: string; available?: Record<string, number> }

/** Controle de testes: muda preço/disponibilidade, sobe a versão e emite o evento. */
export function patchNft(nftId: string, patch: NftPatch): Nft {
  const nft = db().nfts[nftId]
  if (!nft) throw fail.nftNotFound()
  if (patch.price !== undefined) nft.price = patch.price
  for (const [editionId, available] of Object.entries(patch.available ?? {})) {
    const edition = nft.editions.find((item) => item.id === editionId)
    if (!edition) throw fail.notFound('Edição não encontrada')
    edition.available = available
  }
  nft.version += 1
  commit()
  publishNftUpdated(nft)
  return nft
}
