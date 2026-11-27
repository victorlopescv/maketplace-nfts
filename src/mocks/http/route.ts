import { HttpResponse, type HttpResponseResolver } from 'msw'

import { errorToResponse, problemResponse } from '../core/problem'
import { whenReady } from '../db/database'
import { applyNetworkConditions } from '../network/conditions'

export const API = '/api'
export const CONTROL = '/__mock'

type RouteOptions = {
  /** Rotas de controle (`/__mock/*`) não sofrem latência nem falhas do cenário. */
  control?: boolean
}

/**
 * Envolve todo handler: espera o banco, aplica as condições de rede do cenário e converte
 * erros de domínio em `application/problem+json`. O handler só tem os 4 passos do pipeline
 * (sessão → corpo → regra no service → resposta).
 */
export function route(
  resolver: HttpResponseResolver,
  options: RouteOptions = {},
): HttpResponseResolver {
  return async (info) => {
    await whenReady()
    if (!options.control) {
      const outcome = await applyNetworkConditions(info.request)
      if (outcome.kind === 'offline') return HttpResponse.error()
      if (outcome.kind === 'fail') {
        return problemResponse(
          outcome.status,
          'UNAVAILABLE',
          'Serviço temporariamente indisponível',
        )
      }
    }
    try {
      return await resolver(info)
    } catch (error) {
      return errorToResponse(error)
    }
  }
}
