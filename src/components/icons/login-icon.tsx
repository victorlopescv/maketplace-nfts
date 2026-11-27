import type { ComponentProps } from 'react'

/**
 * Ícone do botão "Entrar" (arquivo "Logout" do layout, usado no botão de login). Traço em
 * `currentColor`: herda a cor do texto do botão. Decorativo: o texto "Entrar" nomeia o botão.
 */
export function LoginIcon(props: ComponentProps<'svg'>) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path d="M18.1592 10.1006H8.125" />
      <path d="M15.7202 7.67059L18.1602 10.1006L15.7202 12.5306" />
      <path d="M13.6332 6.35825C13.3582 3.37492 12.2415 2.29158 7.79985 2.29158C1.88234 2.29158 1.88234 4.21658 1.88234 9.99992C1.88234 15.7833 1.88234 17.7083 7.79985 17.7083C12.2415 17.7083 13.3582 16.6249 13.6332 13.6416" />
    </svg>
  )
}
