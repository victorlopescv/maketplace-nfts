import type { z } from 'zod'

import { fail, type FieldError } from '../core/errors'
import { currentScenario } from '../db/database'
import { authenticate, type Authenticated } from '../services/auth-service'
import { guestOwner, userOwner, type CartOwner } from '../services/cart-service'

const GUEST_ID = /^[A-Za-z0-9-]{8,64}$/

export function bearerToken(request: Request): string | null {
  const header = request.headers.get('Authorization')
  const match = header ? /^Bearer (.+)$/.exec(header) : null
  return match?.[1] ?? null
}

/** 1º passo do pipeline: sessão válida (401) e rota não proibida no cenário (403). */
export function requireSession(request: Request): Authenticated {
  const auth = authenticate(bearerToken(request))
  const path = new URL(request.url).pathname
  if (currentScenario().forbiddenPaths.some((prefix) => path.startsWith(prefix))) {
    throw fail.forbidden()
  }
  return auth
}

/**
 * Dono do carrinho: Bearer válido → usuário; sem Bearer → visitante (`X-Guest-Cart`).
 * Bearer inválido ou vencido NÃO cai para visitante: responde 401 (a UI trata a expiração).
 */
export function resolveCartOwner(request: Request): CartOwner {
  if (bearerToken(request)) return userOwner(requireSession(request).user.id)
  const guestId = request.headers.get('X-Guest-Cart')
  if (!guestId || !GUEST_ID.test(guestId)) throw fail.unauthenticated()
  return guestOwner(guestId)
}

function fieldErrors(error: z.ZodError): FieldError[] {
  return error.issues.flatMap((issue): FieldError[] => {
    if (issue.code === 'unrecognized_keys') {
      return issue.keys.map((key) => ({ field: key, message: 'Campo não permitido' }))
    }
    return [{ field: issue.path.join('.'), message: issue.message }]
  })
}

/** 2º passo: corpo validado com o schema `.strict()` do contrato (422 com erros por campo). */
export async function parseBody<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<z.infer<S>> {
  const text = await request.text()
  let json: unknown = {}
  if (text.trim() !== '') {
    try {
      json = JSON.parse(text)
    } catch {
      throw fail.validation([{ field: '', message: 'Corpo da requisição inválido' }])
    }
  }
  const result = schema.safeParse(json)
  if (!result.success) throw fail.validation(fieldErrors(result.error))
  return result.data
}

/** Parâmetro de rota como string (o MSW tipa como `string | string[]`). */
export function param(
  params: Record<string, string | readonly string[] | undefined>,
  name: string,
): string {
  const value = params[name]
  const single = typeof value === 'string' ? value : value?.[0]
  if (typeof single !== 'string' || single === '') throw fail.notFound()
  return single
}
