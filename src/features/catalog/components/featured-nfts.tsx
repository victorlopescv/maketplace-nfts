import { useQuery } from '@tanstack/react-query'

import { featuredQuery } from '../api'
import { NftCard } from './nft-card'
import { NftCardSkeleton } from './nft-grid'

/**
 * "NFT em destaque": um único NFT marcado como `featured` pela API, abaixo dos filtros.
 * É um bloco secundário: enquanto carrega mostra o skeleton; se a API falhar ou não houver
 * destaque, some por inteiro (o catálogo ao lado já mostra o erro, com "Tentar de novo").
 */
export function FeaturedNfts() {
  const query = useQuery(featuredQuery())
  const featured = query.status === 'success' ? query.data.items[0] : undefined
  if (query.status === 'error' || (query.status === 'success' && !featured)) return null

  return (
    <section aria-labelledby="destaques-titulo" className="flex flex-col gap-4">
      <div>
        <h2 id="destaques-titulo" className="text-lg font-bold text-orange uppercase">
          NFT em destaque
        </h2>
        <p className="text-muted-foreground">Oferta limitada</p>
      </div>
      <div className="w-full max-w-64 lg:max-w-none">
        {featured ? (
          <NftCard nft={featured} />
        ) : (
          <div aria-hidden="true">
            <NftCardSkeleton />
          </div>
        )}
      </div>
    </section>
  )
}
