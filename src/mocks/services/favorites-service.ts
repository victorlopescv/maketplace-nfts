import type { Favorites } from '@/contracts'

import { fail } from '../core/errors'
import { commit, db } from '../db/database'

function view(userId: string): Favorites {
  return { nftIds: [...(db().favorites[userId] ?? [])] }
}

export function listFavorites(userId: string): Favorites {
  return view(userId)
}

/** Idempotente: favoritar duas vezes mantém um só registro. */
export function addFavorite(userId: string, nftId: string): Favorites {
  if (!db().nfts[nftId]) throw fail.nftNotFound()
  const current = db().favorites[userId] ?? []
  if (!current.includes(nftId)) db().favorites[userId] = [...current, nftId]
  commit()
  return view(userId)
}

export function removeFavorite(userId: string, nftId: string): Favorites {
  db().favorites[userId] = (db().favorites[userId] ?? []).filter((id) => id !== nftId)
  commit()
  return view(userId)
}
