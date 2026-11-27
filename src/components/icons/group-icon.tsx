import type { ComponentProps } from 'react'

/**
 * Ícone do botão central do menu inferior (arquivo "Group" do layout mobile, redesenhado em SVG
 * para ficar nítido em qualquer densidade). Usa `currentColor` no traço. Decorativo.
 */
export function GroupIcon(props: ComponentProps<'svg'>) {
  return (
    <svg
      viewBox="0 0 27 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path
        d="M10 1.5H8C3.8 1.5 2 3.3 2 7.5V10M17 1.5H19C23.2 1.5 25 3.3 25 7.5V10"
        strokeWidth="1.6"
      />
      <path
        d="M2 14V16.5C2 20.7 3.8 22.5 8 22.5H10M25 14V16.5C25 20.7 23.2 22.5 19 22.5H17"
        strokeWidth="1.6"
      />
      <path d="M1 12H26" strokeWidth="2" />
    </svg>
  )
}
