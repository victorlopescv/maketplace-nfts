import type { ComponentProps } from 'react'

/**
 * Ícone de carrinho do menu inferior (arquivo "Shop" do layout mobile, redesenhado em SVG para
 * ficar nítido em qualquer densidade). Preenche com `currentColor`. Decorativo: o nome acessível
 * vem do `aria-label` do link.
 */
export function ShopIcon(props: ComponentProps<'svg'>) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" focusable="false" {...props}>
      <path
        d="M1.5 2.2h1.3c.6 0 1.1.4 1.2 1l.4 1.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M4.6 5h13.2c.4 0 .7.4.6.8l-1.3 7.4c-.1.7-.7 1.2-1.4 1.2H6.7c-.7 0-1.3-.5-1.4-1.2z" />
      <circle cx="6.9" cy="17.3" r="1.3" />
      <circle cx="14.7" cy="17.3" r="1.3" />
    </svg>
  )
}
