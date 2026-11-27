import { z } from 'zod'

import { QuoteSchema } from './quote'

/** Códigos de erro de domínio (mapa único na UI: docs/estrutura-e-padroes.md §5). */
export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHENTICATED',
  'SESSION_EXPIRED',
  'INVALID_CREDENTIALS',
  'FORBIDDEN',
  'NOT_FOUND',
  'NFT_NOT_FOUND',
  'EMAIL_TAKEN',
  'USERNAME_TAKEN',
  'OUT_OF_STOCK',
  'COUPON_INVALID',
  'COUPON_EXPIRED',
  'QUOTE_OUTDATED',
  'IDEMPOTENCY_MISMATCH',
  'WALLET_ROLE_TAKEN',
  'WALLET_REJECTED',
  'UNAVAILABLE',
] as const
export type ErrorCode = (typeof ERROR_CODES)[number]

/** `application/problem+json` (RFC 9457) com extensões tipadas. */
export const ProblemSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.int(),
  code: z.string(),
  detail: z.string().optional(),
  /** Erros por campo (422/409): `field` usa o mesmo nome do formulário. */
  errors: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
  /** `OUT_OF_STOCK`: unidades disponíveis. */
  available: z.int().nonnegative().optional(),
  /** `QUOTE_OUTDATED`: cotação atual para nova confirmação. */
  quote: QuoteSchema.optional(),
})
export type Problem = z.infer<typeof ProblemSchema>
