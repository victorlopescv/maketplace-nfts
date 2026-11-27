import { useRouterState } from '@tanstack/react-router'
import { Heart } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useAuthPrompt } from '@/features/auth'
import { cn } from '@/lib/utils'

import { useFavorite } from '../api'

type FavoriteButtonProps = {
  nftId: string
  nftName: string
  /** `icon`: coração sobre o card. `labelled`: botão "Favoritar" do detalhe. */
  variant: 'icon' | 'labelled'
}

/**
 * Favoritar. Visitante: pede o login (modal no desktop, página no mobile) e volta para cá.
 * Logado: alterna com atualização otimista (`aria-pressed` + nome fixo, o padrão de botão de
 * alternância).
 */
export function FavoriteButton({ nftId, nftName, variant }: FavoriteButtonProps) {
  const { authenticated, isFavorite, isPending, toggle } = useFavorite(nftId)
  const href = useRouterState({ select: (state) => state.location.href })
  const requestLogin = useAuthPrompt()
  const label = `Favoritar ${nftName}`
  const icon = <Heart className={cn('size-5', isFavorite && 'fill-orange text-orange')} />

  function onClick(): void {
    if (authenticated) toggle()
    else requestLogin({ redirect: href })
  }

  if (variant === 'icon') {
    return (
      <button
        type="button"
        aria-label={authenticated ? label : `${label} (entre para favoritar)`}
        {...(authenticated ? { 'aria-pressed': isFavorite } : {})}
        disabled={isPending}
        onClick={onClick}
        className="absolute top-4 right-4 z-10 grid size-11 place-items-center rounded-full bg-brown-dark/80 text-cream backdrop-blur hover:text-orange"
      >
        {icon}
      </button>
    )
  }

  return (
    <Button
      variant="outline"
      {...(authenticated ? { 'aria-pressed': isFavorite } : { title: 'Entre para favoritar' })}
      disabled={isPending}
      onClick={onClick}
    >
      {icon}
      {isFavorite ? 'Favoritado' : 'Favoritar'}
    </Button>
  )
}
