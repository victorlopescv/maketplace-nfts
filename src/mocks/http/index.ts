import { controlHandlers } from '../control/control-handlers'
import { authHandlers } from './auth'
import { cartHandlers } from './cart'
import { favoriteHandlers } from './favorites'
import { meHandlers } from './me'
import { nftHandlers } from './nfts'
import { orderHandlers } from './orders'
import { quoteHandlers } from './quotes'
import { walletHandlers } from './wallets'

export const httpHandlers = [
  ...authHandlers,
  ...nftHandlers,
  ...favoriteHandlers,
  ...cartHandlers,
  ...quoteHandlers,
  ...orderHandlers,
  ...meHandlers,
  ...walletHandlers,
  ...controlHandlers,
]
