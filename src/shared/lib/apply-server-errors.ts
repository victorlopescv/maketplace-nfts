import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form'

import { isApiError } from '@/shared/api/api-error'

/**
 * Aplica os erros por campo devolvidos pela API (422/409) ao formulário. `fields` lista os
 * campos que o formulário tem (sem isso, o nome vindo do servidor não é um `Path` confiável).
 * O primeiro erro recebe o foco. Devolve `true` se algum erro foi aplicado.
 */
export function applyServerErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  fields: readonly FieldPath<T>[],
  error: unknown,
): boolean {
  if (!isApiError(error)) return false
  let applied = false
  for (const [name, message] of Object.entries(error.fieldErrors)) {
    const field = fields.find((candidate) => candidate === name)
    if (!field) continue
    setError(field, { type: 'server', message }, { shouldFocus: !applied })
    applied = true
  }
  return applied
}
