import { Link } from '@tanstack/react-router'

import type { Nft } from '@/contracts'
import { FavoriteButton } from '@/features/favorites'
import { NftImage } from '@/shared/components/nft-image'
import { formatEthDisplay } from '@/shared/lib/eth'

type NftCardProps = {
  nft: Nft
  /** Imagens acima da dobra carregam já (LCP). */
  priority?: boolean
}

const IMAGE_SIZES = '(min-width: 1024px) 280px, 200px'

/**
 * Card de NFT. O card inteiro é clicável por um link "esticado" no nome (um único foco por
 * card, nome acessível = nome do NFT). Estados são texto, não só cor (ESGOTADO, RARO).
 */
export function NftCard({ nft, priority = false }: NftCardProps) {
  const soldOut = nft.editions.every((edition) => edition.available === 0)
  const rare = nft.attributes.includes('Raro')
  const badge = soldOut ? 'Esgotado' : rare ? 'Raro' : null

  return (
    <article className="relative flex h-full flex-col gap-3 rounded-2xl bg-card p-3 transition-colors hover:bg-accent has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-ring">
      <FavoriteButton nftId={nft.id} nftName={nft.name} variant="icon" />
      <div className="relative overflow-hidden rounded-xl">
        <NftImage
          slug={nft.images[0] ?? ''}
          alt={nft.imageAlt}
          sizes={IMAGE_SIZES}
          priority={priority}
        />
        {badge ? (
          <span className="absolute top-0 left-0 rounded-br-lg bg-primary px-2 py-1 text-xs font-bold text-primary-foreground uppercase">
            {badge}
          </span>
        ) : null}
      </div>
      <div>
        <h3 className="text-sm">
          <Link
            to="/nft/$nftId"
            params={{ nftId: nft.id }}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {nft.name}
          </Link>
        </h3>
        <p className="font-bold text-orange">{formatEthDisplay(nft.price)} ETH</p>
      </div>
    </article>
  )
}
