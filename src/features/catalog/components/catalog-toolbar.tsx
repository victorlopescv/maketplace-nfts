import { Link, useRouterState } from '@tanstack/react-router'
import { Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { NFT_VIEWS, NftSortSchema } from '@/contracts'
import { cn } from '@/lib/utils'

import type { CatalogPatch, CatalogSearch } from '../catalog-search'
import { SORT_LABELS, VIEW_LABELS } from '../constants'

type CatalogToolbarProps = {
  search: CatalogSearch
  update: (patch: CatalogPatch) => void
  /** Texto do contador ("36 NFTs"), anunciado a leitores de tela. */
  statusText: string
  /** Filtros dentro do Sheet (só no mobile). */
  mobileFilters: ReactNode
}

/** Busca (`#busca`), abas, ordenação e, no mobile, o botão que abre os filtros. */
export function CatalogToolbar({ search, update, statusText, mobileFilters }: CatalogToolbarProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const hash = useRouterState({ select: (state) => state.location.hash })

  // O ícone de busca do header leva a `/#busca`: além de rolar, põe o foco no campo.
  useEffect(() => {
    if (hash === 'busca') inputRef.current?.focus()
  }, [hash])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <form
          role="search"
          id="busca"
          className="flex flex-1 scroll-mt-20 gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            const term = inputRef.current?.value.trim() ?? ''
            update({ q: term === '' ? undefined : term })
          }}
        >
          <Label htmlFor="busca-campo" className="sr-only">
            Buscar NFTs por nome, token ou coleção
          </Label>
          <Input
            ref={inputRef}
            id="busca-campo"
            key={search.q ?? ''}
            type="search"
            name="q"
            defaultValue={search.q ?? ''}
            placeholder="Explorar coleções"
            maxLength={80}
            autoComplete="off"
            className="h-11 flex-1"
          />
          <Button type="submit" size="icon" aria-label="Buscar">
            <Search />
          </Button>
        </form>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="lg:hidden" aria-label="Filtros">
              <SlidersHorizontal />
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetTitle>Filtros</SheetTitle>
            <SheetDescription>Refine o catálogo por coleção, preço e rede.</SheetDescription>
            {mobileFilters}
          </SheetContent>
        </Sheet>
      </div>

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
