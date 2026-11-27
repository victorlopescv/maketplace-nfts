import { getRouteApi, useRouterState } from '@tanstack/react-router'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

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
import { cn } from '@/lib/utils'
import { CONTAINER_CLASS } from '@/shared/components/page-container'

import type { CatalogPatch, CatalogSearch } from '../catalog-search'

type CatalogSearchBarProps = {
  search: CatalogSearch
  update: (patch: CatalogPatch) => void
  /** Filtros dentro do Sheet (só no mobile). */
  mobileFilters: ReactNode
}

const route = getRouteApi('/')

/**
 * Busca (`#busca`) e, no mobile, o botão dos filtros. Fica fixa no topo da página.
 * Mobile: sempre visível, no lugar do header. Desktop: escondida até o clique na lupa do header
 * (`/#busca`); depois de aberta, continua visível.
 */
export function CatalogSearchBar({ search, update, mobileFilters }: CatalogSearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const hash = useRouterState({ select: (state) => state.location.hash })
  const [opened, setOpened] = useState(false)
  // Uma vez aberta pela lupa, a busca continua visível (ajuste de estado durante a renderização).
  if (hash === 'busca' && !opened) setOpened(true)
  const open = opened || search.q !== undefined
  const navigate = route.useNavigate()

  /** Desktop: fecha a barra, limpa o termo e tira `#busca` da URL (senão ela reabriria sozinha). */
  function close(): void {
    setOpened(false)
    void navigate({
      search: (previous) => ({
        ...previous,
        q: undefined,
        ...(previous.q !== undefined && { page: 1 }),
      }),
      hash: '',
      replace: true,
      resetScroll: false,
    })
  }

  useEffect(() => {
    if (hash === 'busca') inputRef.current?.focus()
  }, [hash])

  return (
    <div
      className={cn(
        'sticky top-0 z-30 border-b border-border bg-background/95 py-3 backdrop-blur lg:top-16',
        !open && 'lg:hidden',
      )}
    >
      <div className={cn(CONTAINER_CLASS, 'flex gap-2')}>
        <form
          role="search"
          id="busca"
          className="mx-auto flex max-w-[900px] flex-1 gap-2"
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
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden hover:text-orange lg:inline-flex"
            aria-label="Fechar busca"
            onClick={close}
          >
            <X />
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
    </div>
  )
}
