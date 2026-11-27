import { HttpResponse, http } from 'msw'

import * as favorites from '../services/favorites-service'
import { param, requireSession } from './guard'
import { API, route } from './route'

export const favoriteHandlers = [
  http.get(
    `${API}/me/favorites`,
    route(({ request }) => {
      return HttpResponse.json(favorites.listFavorites(requireSession(request).user.id))
    }),
  ),
  http.put(
    `${API}/me/favorites/:nftId`,
    route(({ request, params }) => {
      const { user } = requireSession(request)
      return HttpResponse.json(favorites.addFavorite(user.id, param(params, 'nftId')))
    }),
  ),
  http.delete(
    `${API}/me/favorites/:nftId`,
    route(({ request, params }) => {
      const { user } = requireSession(request)
      return HttpResponse.json(favorites.removeFavorite(user.id, param(params, 'nftId')))
    }),
  ),
]
