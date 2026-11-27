import axios from 'axios'

import { env } from '@/app/env'
import { guestCart } from '@/shared/session/guest-cart'
import { sessionStore } from '@/shared/session/session-store'

import { toApiError } from './api-error'
import { mocksReady } from './mocks-ready'

export const REQUEST_TIMEOUT_MS = 10_000

/** Única porta HTTP do app (enunciado §4). Toda chamada REST passa por aqui. */
export const http = axios.create({
  baseURL: env.apiUrl,
  timeout: REQUEST_TIMEOUT_MS,
  headers: { Accept: 'application/json' },
})

http.interceptors.request.use(async (config) => {
  // As requisições esperam o service worker do MSW; o render, não.
  await mocksReady
  const token = sessionStore.getToken()
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  else config.headers.set('X-Guest-Cart', guestCart.getId())
  return config
})

http.interceptors.response.use(undefined, (error: unknown) => {
  const apiError = toApiError(error)
  // 401 com token enviado = sessão inválida ou vencida: um único lugar a trata.
  const sentToken = sessionStore.getToken() !== null
  if (sentToken && (apiError.code === 'SESSION_EXPIRED' || apiError.code === 'UNAUTHENTICATED')) {
    sessionStore.expire()
  }
  return Promise.reject(apiError)
})
