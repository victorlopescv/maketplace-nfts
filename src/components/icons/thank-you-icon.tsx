import type { ComponentProps } from 'react'

/**
 * Envelope com cartão "THANK YOU" da tela de confirmação (como no layout). Traço em
 * `currentColor`. Decorativo: o título da página já diz o resultado.
 */
export function ThankYouIcon(props: ComponentProps<'svg'>) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path d="M6 28 32 8l26 20v26a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z" />
      <path d="M6 28l26 18 26-18" />
      <rect x="18" y="12" width="28" height="22" rx="2" fill="var(--color-card)" />
      <path d="M24 20h16M24 25h16M28 30h8" />
    </svg>
  )
}
