import type { z } from 'zod'

import { ApiError } from './api-error'

/**
 * Valida a resposta da API contra o contrato (zod) na borda. Resposta fora do contrato vira
 * `INVALID_RESPONSE`; dentro do app, os tipos já são confiáveis.
 */
export function parse<S extends z.ZodType>(schema: S, data: unknown): z.infer<S> {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw new ApiError('INVALID_RESPONSE', 'A resposta do servidor não segue o contrato', {
      fieldErrors: { _: result.error.message },
    })
  }
  return result.data
}
