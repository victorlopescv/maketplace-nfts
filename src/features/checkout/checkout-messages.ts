import { isApiError } from '@/shared/api/api-error'

/** Mensagem de falha ao enviar o pedido, pelo `code` da API (nunca pelo texto). */
export function submitMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.code === 'QUOTE_OUTDATED') {
      return 'Os valores mudaram desde a sua revisão. Confira o resumo atualizado e confirme de novo.'
    }
    if (error.code === 'OUT_OF_STOCK') {
      return error.available === 0
        ? 'Uma das edições esgotou. Remova o item no carrinho para continuar.'
        : `Restam apenas ${(error.available ?? 0).toString()} unidades de um dos itens. Ajuste o carrinho.`
    }
    if (error.code === 'VALIDATION_ERROR') {
      return Object.values(error.fieldErrors)[0] ?? 'Revise os dados do pedido.'
    }
    if (error.retryable) {
      return 'Sem resposta do servidor. Sua compra pode ter sido criada: confirmar de novo não cobra duas vezes.'
    }
  }
  return 'Não foi possível enviar o pedido. Tente de novo.'
}
