import { HttpResponse } from 'msw'

import type { Problem } from '@/contracts'

import { DomainError } from './errors'

const PROBLEM_TYPE_BASE = 'https://kurio.test/problems/'

export function problemResponse(
  status: number,
  code: string,
  title: string,
  extra: Partial<Pick<Problem, 'errors' | 'available' | 'quote' | 'detail'>> = {},
): Response {
  const body: Problem = {
    type: `${PROBLEM_TYPE_BASE}${code.toLowerCase().replace(/_/g, '-')}`,
    title,
    status,
    code,
    ...extra,
  }
  return HttpResponse.json(body, {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  })
}

/** Erros esperados viram problem+json; inesperados viram 500 sem vazar detalhes internos. */
export function errorToResponse(error: unknown): Response {
  if (error instanceof DomainError) {
    return problemResponse(error.status, error.code, error.message, error.extra)
  }
  console.error('[mock] erro inesperado', error)
  return problemResponse(500, 'UNAVAILABLE', 'Erro interno do servidor simulado')
}
