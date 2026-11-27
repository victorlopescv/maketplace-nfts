import type { ErrorCode, Problem, Quote } from '@/contracts'

export type FieldError = { field: string; message: string }

/** Erro de domínio: o `route()` o converte em `application/problem+json`. */
export class DomainError extends Error {
  readonly status: number
  readonly code: ErrorCode
  readonly extra: Partial<Pick<Problem, 'errors' | 'available' | 'quote' | 'detail'>>

  constructor(
    status: number,
    code: ErrorCode,
    title: string,
    extra: Partial<Pick<Problem, 'errors' | 'available' | 'quote' | 'detail'>> = {},
  ) {
    super(title)
    this.name = 'DomainError'
    this.status = status
    this.code = code
    this.extra = extra
  }
}

export const fail = {
  unauthenticated: () => new DomainError(401, 'UNAUTHENTICATED', 'Faça login para continuar'),
  sessionExpired: () => new DomainError(401, 'SESSION_EXPIRED', 'Sua sessão expirou'),
  invalidCredentials: () =>
    new DomainError(401, 'INVALID_CREDENTIALS', 'E-mail ou senha incorretos'),
  forbidden: () => new DomainError(403, 'FORBIDDEN', 'Você não tem permissão para esta ação'),
  notFound: (title = 'Recurso não encontrado') => new DomainError(404, 'NOT_FOUND', title),
  nftNotFound: () => new DomainError(404, 'NFT_NOT_FOUND', 'NFT não encontrado'),
  validation: (errors: FieldError[], title = 'Dados inválidos') =>
    new DomainError(422, 'VALIDATION_ERROR', title, { errors }),
  conflict: (code: ErrorCode, title: string, errors?: FieldError[]) =>
    new DomainError(409, code, title, errors ? { errors } : {}),
  outOfStock: (available: number) =>
    new DomainError(409, 'OUT_OF_STOCK', 'Quantidade indisponível', { available }),
  quoteOutdated: (quote: Quote) =>
    new DomainError(409, 'QUOTE_OUTDATED', 'Os valores mudaram. Revise e confirme de novo.', {
      quote,
    }),
  unavailable: () => new DomainError(503, 'UNAVAILABLE', 'Serviço temporariamente indisponível'),
}
