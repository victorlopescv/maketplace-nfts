import { cn } from '@/lib/utils'

type NftImageProps = {
  /** Chave da imagem (`sunglasses`): arquivo `/images/nfts/<slug>.webp`, 250×250. */
  slug: string
  alt: string
  /** Imagem do LCP: carrega já e com prioridade alta. */
  priority?: boolean
  className?: string
}

/** Imagem de NFT: WebP quadrado de 250×250, com dimensões declaradas (evita CLS). */
export function NftImage({ slug, alt, priority = false, className }: NftImageProps) {
  return (
    <img
      src={`/images/nfts/${slug}.webp`}
      alt={alt}
      width={250}
      height={250}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      {...(priority ? { fetchPriority: 'high' as const } : {})}
      className={cn('aspect-square w-full object-cover', className)}
    />
  )
}
