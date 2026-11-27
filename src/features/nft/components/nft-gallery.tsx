import { useState } from 'react'

import { cn } from '@/lib/utils'
import { NftImage } from '@/shared/components/nft-image'

type NftGalleryProps = { images: readonly string[]; alt: string }

/**
 * Galeria: imagem principal e miniaturas. As miniaturas são botões (Tab + Enter/Espaço) com
 * `aria-pressed`; a imagem principal é a do LCP do detalhe (prioridade alta).
 * Desktop: miniaturas em coluna à esquerda; mobile: em linha abaixo da imagem.
 */
export function NftGallery({ images, alt }: NftGalleryProps) {
  const [selected, setSelected] = useState(0)
  const current = images[selected] ?? images[0] ?? ''

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-3 lg:max-w-none lg:flex-row-reverse lg:gap-4">
      <div className="min-w-0 flex-1 overflow-hidden rounded-2xl bg-card p-2 lg:p-3">
        <NftImage
          key={current}
          slug={current}
          alt={`${alt} (imagem ${(selected + 1).toString()} de ${images.length.toString()})`}
          sizes="(min-width: 1024px) 540px, 100vw"
          priority
          className="rounded-xl"
        />
      </div>

      {images.length > 1 ? (
        <ul aria-label="Miniaturas" className="flex gap-2 lg:w-24 lg:flex-col">
          {images.map((slug, index) => (
            <li key={slug} className="w-20 shrink-0 lg:w-full">
              <button
                type="button"
                aria-label={`Ver imagem ${(index + 1).toString()} de ${images.length.toString()}`}
                aria-pressed={index === selected}
                onClick={() => {
                  setSelected(index)
                }}
                className={cn(
                  'block w-full overflow-hidden rounded-xl border-2 border-transparent transition-colors',
                  index === selected ? 'border-orange' : 'hover:border-orange-detail',
                )}
              >
                <NftImage slug={slug} alt="" sizes="96px" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
