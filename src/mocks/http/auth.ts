import { HttpResponse, http } from 'msw'

import { LoginBodySchema, RegisterBodySchema } from '@/contracts'

import * as authService from '../services/auth-service'
import { parseBody, requireSession } from './guard'
import { API, route } from './route'

export const authHandlers = [
  http.post(
    `${API}/auth/register`,
    route(async ({ request }) => {
      const body = await parseBody(request, RegisterBodySchema)
      return HttpResponse.json(await authService.register(body), { status: 201 })
    }),
  ),
  http.post(
    `${API}/auth/login`,
    route(async ({ request }) => {
      const body = await parseBody(request, LoginBodySchema)
      return HttpResponse.json(await authService.login(body))
    }),
  ),
  http.get(
    `${API}/auth/session`,
    route(({ request }) => {
      return HttpResponse.json(authService.currentSession(requireSession(request)))
    }),
  ),
  http.post(
    `${API}/auth/logout`,
    route(({ request }) => {
      authService.logout(requireSession(request).token)
      return new HttpResponse(null, { status: 204 })
    }),
  ),
]
