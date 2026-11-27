import { cn } from '@/lib/utils'

type NftImageProps = {
  /** Slug da arte (`emerald-ape`): arquivos `/images/nfts/<slug>-400.webp` e `-800.webp`. */
  slug: string
  alt: string
  /** Largura renderizada, para o navegador escolher entre 400w e 800w. */
  sizes: string
  /** Imagem do LCP: carrega já e com prioridade alta. */
  priority?: boolean
  className?: string
}

/** Imagem de NFT: WebP em 2 larguras (`srcset`), quadrada, com dimensões (evita CLS). */
export function NftImage({ slug, alt, sizes, priority = false, className }: NftImageProps) {
  const base = `/images/nfts/${slug}`
  return (
    <img
      src={`${base}-400.webp`}
      srcSet={`${base}-400.webp 400w, ${base}-800.webp 800w`}
      sizes={sizes}
      alt={alt}
      width={800}
      height={800}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      {...(priority ? { fetchPriority: 'high' as const } : {})}
      className={cn('aspect-square w-full object-cover', className)}
    />
  )
}
