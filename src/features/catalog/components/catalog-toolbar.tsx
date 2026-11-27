import { Link } from '@tanstack/react-router'

import { NFT_VIEWS, NftSortSchema } from '@/contracts'
import { cn } from '@/lib/utils'

import type { CatalogPatch, CatalogSearch } from '../catalog-search'
import { SORT_LABELS, VIEW_LABELS } from '../constants'

type CatalogToolbarProps = {
  search: CatalogSearch
  update: (patch: CatalogPatch) => void
  /** Texto do contador ("36 NFTs"), anunciado a leitores de tela. */
  statusText: string
}

/** Abas, ordenação e contador. A busca fica em `CatalogSearchBar`. */
export function CatalogToolbar({ search, update, statusText }: CatalogToolbarProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <nav aria-label="Visualização do catálogo">
          <ul className="flex gap-5">
            {NFT_VIEWS.map((view) => {
              const active = search.view === view
              return (
                <li key={view}>
                  <Link
                    to="/"
                    search={(previous) => ({ ...previous, view, page: 1 })}
                    hash="catalogo"
                    aria-current={active ? 'true' : undefined}
                    className={cn(
                      'inline-flex min-h-11 items-center border-b-2 border-transparent whitespace-nowrap hover:text-orange',
                      active && 'border-orange font-bold text-orange',
                    )}
                  >
                    {VIEW_LABELS[view]}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <label className="flex items-center gap-2">
          <span className="text-muted-foreground">Ordenar por</span>
          <select
            name="ordenar"
            value={search.sort}
            onChange={(event) => {
              const sort = NftSortSchema.safeParse(event.target.value)
              if (sort.success) update({ sort: sort.data })
            }}
            className="h-11 rounded-md border border-input bg-brown-warm px-2 text-foreground"
          >
            {NftSortSchema.options.map((sort) => (
              <option key={sort} value={sort}>
                {SORT_LABELS[sort]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p role="status" aria-live="polite" className="text-muted-foreground">
        {statusText}
      </p>
    </div>
  )
}
