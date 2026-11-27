import { useSyncExternalStore } from 'react'

/** Único breakpoint do projeto (2 displays): a partir de 1024 px é o layout desktop. */
export const DESKTOP_QUERY = '(min-width: 1024px)'

/** `true` quando a media query casa (reativo a redimensionar e girar a tela). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => {
        list.removeEventListener('change', onChange)
      }
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export function useIsDesktop(): boolean {
  return useMediaQuery(DESKTOP_QUERY)
}
