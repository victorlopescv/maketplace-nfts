import { isApiError } from '@/shared/api/api-error'

/** Mensagem de erro de uma mutation do carrinho, pelo `code` da API (nunca pelo texto). */
export function cartErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.code === 'OUT_OF_STOCK') {
      return error.available === 0
        ? 'Esta edição esgotou.'
        : `Restam apenas ${(error.available ?? 0).toString()} unidades desta edição.`
    }
    if (error.code === 'NOT_FOUND') return 'Este item não está mais no carrinho.'
    if (error.retryable) return 'Não foi possível falar com o servidor. Tente de novo.'
  }
  return 'Não foi possível atualizar o carrinho. Tente de novo.'
}
