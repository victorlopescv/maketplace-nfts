import type { z } from 'zod'

import type { CreateWalletBodySchema, Wallet, WalletInputSchema, WalletList } from '@/contracts'

import { DomainError, fail } from '../core/errors'
import { commit, currentScenario, db, nextId } from '../db/database'
import type { WalletRecord } from '../db/types'

function toWallet(record: WalletRecord): Wallet {
  const { userId, ...wallet } = record
  return wallet
}

/** Só carteiras do próprio usuário: id alheio responde 404 (não revela que existe). */
function owned(userId: string, walletId: string): WalletRecord {
  const wallet = db().wallets.find((item) => item.id === walletId && item.userId === userId)
  if (!wallet) throw fail.notFound('Carteira não encontrada')
  return wallet
}

export function listWallets(userId: string): WalletList {
  const items = db()
    .wallets.filter((item) => item.userId === userId)
    .sort((a, b) => (a.role === b.role ? 0 : a.role === 'primary' ? -1 : 1))
  return { items: items.map(toWallet) }
}

export function createWallet(userId: string, body: z.infer<typeof CreateWalletBodySchema>): Wallet {
  const taken = db().wallets.some((item) => item.userId === userId && item.role === body.role)
  if (taken) {
    const label = body.role === 'primary' ? 'principal' : 'secundária'
    throw fail.conflict('WALLET_ROLE_TAKEN', `Você já tem uma carteira ${label}`, [
      { field: 'role', message: `Você já tem uma carteira ${label}` },
    ])
  }
  const record: WalletRecord = {
    ...body,
    id: nextId('wallet'),
    userId,
    connection: 'disconnected',
  }
  db().wallets.push(record)
  commit()
  return toWallet(record)
}

/** O papel (principal/secundária) não muda; o resto sim. */
export function updateWallet(
  userId: string,
  walletId: string,
  body: z.infer<typeof WalletInputSchema>,
): Wallet {
  const wallet = owned(userId, walletId)
  Object.assign(wallet, body)
  commit()
  return toWallet(wallet)
}

/** Simula conectar a carteira; o cenário `wallet-rejected` faz o usuário recusar. */
export function connectWallet(userId: string, walletId: string): Wallet {
  const wallet = owned(userId, walletId)
  if (currentScenario().wallet.connectOutcome === 'rejected') {
    throw new DomainError(409, 'WALLET_REJECTED', 'A conexão foi recusada na carteira')
  }
  wallet.connection = 'connected'
  commit()
  return toWallet(wallet)
}

export function disconnectWallet(userId: string, walletId: string): Wallet {
  const wallet = owned(userId, walletId)
  wallet.connection = 'disconnected'
  commit()
  return toWallet(wallet)
}
