import type { Nft } from '@/contracts'
import { Skeleton } from '@/components/ui/skeleton'

import { NftCard } from './nft-card'

/** Grade fluida (sem breakpoints além do `lg`): as colunas se ajustam à largura disponível. */
const GRID_CLASS =
  'grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3 lg:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] lg:gap-5'

/** Catálogo: no desktop são sempre 3 colunas (layout); no mobile a grade continua fluida. */
const THREE_COLUMNS_CLASS =
  'grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3 lg:grid-cols-3 lg:gap-5'

const ABOVE_THE_FOLD = 2

type NftGridProps = {
  items: readonly Nft[]
  /** `three`: 3 colunas no desktop. Padrão `fluid`: as colunas se ajustam à largura. */
  columns?: 'fluid' | 'three'
}

export function NftGrid({ items, columns = 'fluid' }: NftGridProps) {
  return (
    <ul className={columns === 'three' ? THREE_COLUMNS_CLASS : GRID_CLASS}>
      {items.map((nft, index) => (
        <li key={nft.id}>
          <NftCard nft={nft} priority={index < ABOVE_THE_FOLD} />
        </li>
      ))}
    </ul>
  )
}

/** Mesmas dimensões do card real (imagem quadrada + 2 linhas): sem deslocamento de layout. */
export function NftCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-card p-3">
      <Skeleton className="aspect-square w-full rounded-xl" />
      <div>
        <Skeleton className="mb-0.5 h-[1.3rem] w-3/4" />
        <Skeleton className="h-[1.3rem] w-1/3" />
      </div>
    </div>
  )
}

const SKELETON_IDS = Array.from({ length: 12 }, (_, position) => `skeleton-${position.toString()}`)

export function NftGridSkeleton({
  count = 12,
  columns = 'fluid',
}: { count?: number } & Pick<NftGridProps, 'columns'>) {
  return (
    <ul aria-hidden="true" className={columns === 'three' ? THREE_COLUMNS_CLASS : GRID_CLASS}>
      {SKELETON_IDS.slice(0, count).map((id) => (
        <li key={id}>
          <NftCardSkeleton />
        </li>
      ))}
    </ul>
  )
}
