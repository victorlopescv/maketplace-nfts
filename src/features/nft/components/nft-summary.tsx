import { Star } from 'lucide-react'

import type { Nft } from '@/contracts'
import { formatEthDisplay } from '@/shared/lib/eth'

const STARS = [1, 2, 3, 4, 5] as const

/** Nota em estrelas com alternativa textual ("Nota 4.5 de 5"). */
function Rating({ average, count }: Nft['rating']) {
  const filled = Math.round(average)
  return (
    <p className="flex items-center gap-2 text-muted-foreground">
      <span role="img" aria-label={`Nota ${average.toString()} de 5`} className="flex">
        {STARS.map((star) => (
          <Star
            key={star}
            aria-hidden="true"
            className={
              star <= filled ? 'size-4 fill-orange text-orange' : 'size-4 text-orange-detail'
            }
          />
        ))}
      </span>
      {count.toString()} avaliações de colecionadores
    </p>
  )
}

/** Título, preço, nota e descrição do NFT. */
export function NftSummary({ nft }: { nft: Nft }) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold lg:text-3xl">{nft.name}</h1>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <p className="text-2xl font-bold text-orange">{formatEthDisplay(nft.price)} ETH</p>
        <Rating {...nft.rating} />
      </div>
      <section aria-labelledby="sobre-nft">
        <h2 id="sobre-nft" className="font-bold">
          Sobre este NFT:
        </h2>
        <p className="mt-1 text-beige">{nft.description}</p>
      </section>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-muted-foreground">
        <dt>ID do token:</dt>
        <dd>#{nft.tokenId}</dd>
        <dt>Coleção:</dt>
        <dd>{nft.collection.name}</dd>
        <dt>Rede:</dt>
        <dd className="capitalize">{nft.network}</dd>
        <dt>Atributos:</dt>
        <dd>{nft.attributes.join(', ')}</dd>
      </dl>
    </div>
  )
}
