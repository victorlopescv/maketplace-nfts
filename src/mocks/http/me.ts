import { HttpResponse, http } from 'msw'

import { AvatarBodySchema, ChangePasswordBodySchema, UpdateProfileBodySchema } from '@/contracts'

import * as profile from '../services/profile-service'
import { parseBody, requireSession } from './guard'
import { API, route } from './route'

export const meHandlers = [
  http.get(
    `${API}/me/profile`,
    route(({ request }) => HttpResponse.json(profile.getProfile(requireSession(request).user.id))),
  ),
  http.patch(
    `${API}/me/profile`,
    route(async ({ request }) => {
      const { user } = requireSession(request)
      const body = await parseBody(request, UpdateProfileBodySchema)
      return HttpResponse.json(profile.updateProfile(user.id, body))
    }),
  ),
  http.put(
    `${API}/me/avatar`,
    route(async ({ request }) => {
      const { user } = requireSession(request)
      const body = await parseBody(request, AvatarBodySchema)
      return HttpResponse.json(profile.setAvatar(user.id, body.dataUrl))
    }),
  ),
  http.post(
    `${API}/me/password`,
    route(async ({ request }) => {
      const { user, token } = requireSession(request)
      const body = await parseBody(request, ChangePasswordBodySchema)
      await profile.changePassword(user.id, token, body)
      return new HttpResponse(null, { status: 204 })
    }),
  ),
]
