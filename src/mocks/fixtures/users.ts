import type { WalletRole } from '@/contracts'
import type { Network, WalletType } from '@/contracts'

/** Credenciais fictícias (README). Só o hash PBKDF2 chega ao banco do mock (feito no seed). */
export const FIXTURE_PASSWORD = 'Kurio#2026'

export type UserFixture = {
  id: string
  username: string
  displayName: string
  email: string
  ensName: string
  walletNickname: string
}

export type WalletFixture = {
  id: string
  userId: string
  role: WalletRole
  displayName: string
  nickname: string
  profileName: string
  network: Network
  address: string
  walletType: WalletType
  email: string
  ensName: string
  referralCode: string
}

export const USERS: readonly UserFixture[] = [
  {
    id: 'u-ana',
    username: 'ana',
    displayName: 'Ana Souza',
    email: 'ana@kurio.test',
    ensName: 'anasouza',
    walletNickname: 'Principal',
  },
  {
    id: 'u-bruno',
    username: 'bruno',
    displayName: 'Bruno Lima',
    email: 'bruno@kurio.test',
    ensName: 'brunolima',
    walletNickname: 'Principal',
  },
]

export const WALLETS: readonly WalletFixture[] = [
  {
    id: 'w-ana-principal',
    userId: 'u-ana',
    role: 'primary',
    displayName: 'Ana Souza',
    nickname: 'Principal',
    profileName: 'Ana Colecionadora',
    network: 'ethereum',
    address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    walletType: 'metamask',
    email: 'ana@kurio.test',
    ensName: 'anasouza',
    referralCode: 'KURIO-ANA',
  },
  {
    id: 'w-ana-reserva',
    userId: 'u-ana',
    role: 'secondary',
    displayName: 'Ana Souza',
    nickname: 'Reserva',
    profileName: 'Ana Colecionadora',
    network: 'polygon',
    address: '0x2546BcD3c84621e976D8185a91A922aE77ECEc30',
    walletType: 'walletconnect',
    email: 'ana@kurio.test',
    ensName: 'anasouza',
    referralCode: 'KURIO-ANA',
  },
  {
    id: 'w-bruno-principal',
    userId: 'u-bruno',
    role: 'primary',
    displayName: 'Bruno Lima',
    nickname: 'Principal',
    profileName: 'Bruno Colecionador',
    network: 'polygon',
    address: '0xbDA5747bFD65F08deb54cb465eB87D40e51B197E',
    walletType: 'coinbase',
    email: 'bruno@kurio.test',
    ensName: 'brunolima',
    referralCode: 'KURIO-BRUNO',
  },
]
