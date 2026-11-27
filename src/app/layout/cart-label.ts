/** Texto acessível do carrinho (o selo numérico é decorativo). */
export function cartAriaLabel(count: number): string {
  if (count === 0) return 'Carrinho vazio'
  return `Carrinho, ${count.toString()} ${count === 1 ? 'item' : 'itens'}`
}
