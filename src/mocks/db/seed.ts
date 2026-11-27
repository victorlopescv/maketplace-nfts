import { hashPassword } from '../core/password'
import { buildNfts } from '../fixtures/nfts'
import { FIXTURE_PASSWORD, USERS, WALLETS } from '../fixtures/users'
import type { Scenario } from '../scenarios/types'
import type { DbState, UserRecord, WalletRecord } from './types'

export const SEED_VERSION = 1

/** Estado inicial de um cenário. Determinístico: mesma semente, mesmo estado. */
export async function buildSeed(scenario: Scenario): Promise<DbState> {
  const nfts = scenario.catalog === 'empty' ? [] : buildNfts(scenario.seed)

  const users: Record<string, UserRecord> = {}
  for (const fixture of USERS) {
    const { hash, salt } = await hashPassword(FIXTURE_PASSWORD)
    users[fixture.id] = { ...fixture, avatarUrl: null, passwordHash: hash, passwordSalt: salt }
  }

  const wallets: WalletRecord[] = WALLETS.map((wallet) => ({
    ...wallet,
    connection: 'disconnected',
  }))

  return {
    seedVersion: SEED_VERSION,
    scenarioId: scenario.id,
    seq: 0,
    nfts: Object.fromEntries(nfts.map((nft) => [nft.id, nft])),
    users,
    sessions: {},
    favorites: {},
    carts: {},
    wallets,
    quotes: {},
    orders: {},
    idempotency: {},
  }
}
