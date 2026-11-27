import { HttpResponse, http } from 'msw'

import { CreateWalletBodySchema, WalletInputSchema } from '@/contracts'

import * as wallets from '../services/wallet-service'
import { parseBody, param, requireSession } from './guard'
import { API, route } from './route'

export const walletHandlers = [
  http.get(
    `${API}/me/wallets`,
    route(({ request }) => HttpResponse.json(wallets.listWallets(requireSession(request).user.id))),
  ),
  http.post(
    `${API}/me/wallets`,
    route(async ({ request }) => {
      const { user } = requireSession(request)
      const body = await parseBody(request, CreateWalletBodySchema)
      return HttpResponse.json(wallets.createWallet(user.id, body), { status: 201 })
    }),
  ),
  http.patch(
    `${API}/me/wallets/:id`,
    route(async ({ request, params }) => {
      const { user } = requireSession(request)
      const body = await parseBody(request, WalletInputSchema)
      return HttpResponse.json(wallets.updateWallet(user.id, param(params, 'id'), body))
    }),
  ),
  http.post(
    `${API}/me/wallets/:id/connect`,
    route(({ request, params }) => {
      const { user } = requireSession(request)
      return HttpResponse.json(wallets.connectWallet(user.id, param(params, 'id')))
    }),
  ),
  http.post(
    `${API}/me/wallets/:id/disconnect`,
    route(({ request, params }) => {
      const { user } = requireSession(request)
      return HttpResponse.json(wallets.disconnectWallet(user.id, param(params, 'id')))
    }),
  ),
]
