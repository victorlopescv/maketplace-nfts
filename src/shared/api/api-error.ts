import { isAxiosError, isCancel } from 'axios'

import { ERROR_CODES, ProblemSchema, type ErrorCode, type Quote } from '@/contracts'

export type ApiErrorCode =
  ErrorCode | 'NETWORK' | 'TIMEOUT' | 'CANCELED' | 'INVALID_RESPONSE' | 'UNKNOWN'

export type FieldErrors = Record<string, string>

/**
 * Toda falha de API vira isto. A UI decide pelo `code` (mapa em docs/estrutura-e-padroes.md §5),
 * nunca pelo texto da mensagem.
 */
export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly status: number | null
  /** Primeira mensagem por campo (`errors[]` do problem+json). */
  readonly fieldErrors: FieldErrors
  readonly available: number | undefined
  readonly quote: Quote | undefined

  constructor(
    code: ApiErrorCode,
    message: string,
    options: {
      status?: number | null
      fieldErrors?: FieldErrors
      available?: number | undefined
      quote?: Quote | undefined
    } = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = options.status ?? null
    this.fieldErrors = options.fieldErrors ?? {}
    this.available = options.available
    this.quote = options.quote
  }

  /** Vale tentar de novo: rede, timeout ou 5xx (nunca 4xx). */
  get retryable(): boolean {
    return this.code === 'NETWORK' || this.code === 'TIMEOUT' || this.code === 'UNAVAILABLE'
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

const STATUS_CODES: Record<number, ApiErrorCode> = {
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'UNKNOWN',
  422: 'VALIDATION_ERROR',
}

/** Código desconhecido (servidor novo, contrato velho) vira `UNKNOWN` em vez de quebrar a UI. */
function knownCode(code: string): ApiErrorCode {
  return ERROR_CODES.find((item) => item === code) ?? 'UNKNOWN'
}

/** Normaliza qualquer erro (Axios, cancelamento, contrato inválido) em `ApiError`. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (isCancel(error)) return new ApiError('CANCELED', 'Requisição cancelada')

  if (isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new ApiError('TIMEOUT', 'A requisição demorou demais')
    }
    const response = error.response
    if (!response) return new ApiError('NETWORK', 'Sem conexão com o servidor')

    const status = response.status
    const problem = ProblemSchema.safeParse(response.data)
    if (problem.success) {
      const fieldErrors: FieldErrors = {}
      for (const item of problem.data.errors ?? []) fieldErrors[item.field] ??= item.message
      return new ApiError(knownCode(problem.data.code), problem.data.title, {
        status,
        fieldErrors,
        available: problem.data.available,
        quote: problem.data.quote,
      })
    }
    const code: ApiErrorCode = status >= 500 ? 'UNAVAILABLE' : (STATUS_CODES[status] ?? 'UNKNOWN')
    return new ApiError(code, `Erro ${status.toString()}`, { status })
  }

  return new ApiError('UNKNOWN', error instanceof Error ? error.message : 'Erro desconhecido')
}
