import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import type { Network, NftPage } from '@/contracts'
import { Skeleton } from '@/components/ui/skeleton'

import { hasActiveFilters, type CatalogPatch, type CatalogSearch } from '../catalog-search'
import { NETWORK_LABELS } from '../constants'
import { PriceFilter } from './price-filter'

type CatalogFiltersProps = {
  /** `undefined` enquanto a 1ª consulta carrega (ou se ela falhou: ver `failed`). */
  data: NftPage | undefined
  /** A consulta falhou: mostra aviso em vez de skeleton eterno. */
  failed?: boolean
  search: CatalogSearch
  update: (patch: CatalogPatch) => void
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-base font-bold">{title}</legend>
      {children}
    </fieldset>
  )
}

type OptionProps = {
  /** `name`/`value` do checkbox: identificam o campo (DevTools > Issues) sem mudar o nome acessível. */
  name: string
  value: string
  label: string
  count: number
  checked: boolean
  onChange: (checked: boolean) => void
}

/** Opção de filtro: checkbox nativo (teclado e leitor de tela de graça), alvo de toque ≥ 44 px. */
function Option({ name, value, label, count, checked, onChange }: OptionProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-2">
      <span className="flex items-center gap-3">
        <input
          type="checkbox"
          name={name}
          value={value}
          checked={checked}
          onChange={(event) => {
            onChange(event.target.checked)
          }}
          className="size-5 accent-orange"
        />
        {label}
      </span>
      <span className="text-muted-foreground">({count})</span>
    </label>
  )
}

function toggle<T extends string>(list: readonly T[] | undefined, value: T, on: boolean): T[] {
  const without = (list ?? []).filter((item) => item !== value)
  return on ? [...without, value] : without
}

function FiltersSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      {['a', 'b', 'c', 'd', 'e', 'f'].map((id) => (
        <Skeleton key={id} className="h-6 w-full" />
      ))}
    </div>
  )
}

/** Filtros combináveis (coleção, faixa de preço, rede). Mesmo componente no desktop e no Sheet. */
export function CatalogFilters({ data, failed = false, search, update }: CatalogFiltersProps) {
  if (!data) {
    return failed ? (
      <p className="text-muted-foreground">
        Os filtros ficam indisponíveis enquanto a lista não carrega.
      </p>
    ) : (
      <FiltersSkeleton />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <FilterGroup title="Coleções">
        {data.facets.collections.map((facet) => (
          <Option
            key={facet.id}
            name="colecao"
            value={facet.id}
            label={facet.name}
            count={facet.count}
            checked={search.collection?.includes(facet.id) ?? false}
            onChange={(on) => {
              update({ collection: toggle(search.collection, facet.id, on) })
            }}
          />
        ))}
      </FilterGroup>

      <FilterGroup title="Faixa de preço">
        <PriceFilter
          key={`${search.min ?? ''}-${search.max ?? ''}-${data.priceRange.min}-${data.priceRange.max}`}
          range={data.priceRange}
          applied={{ min: search.min, max: search.max }}
          onApply={(min, max) => {
            update({ min, max })
          }}
        />
      </FilterGroup>

      <FilterGroup title="Rede">
        {data.facets.networks.map((facet) => (
          <Option
            key={facet.id}
            name="rede"
            value={facet.id}
            label={NETWORK_LABELS[facet.id]}
            count={facet.count}
            checked={search.network?.includes(facet.id) ?? false}
            onChange={(on) => {
              const next: Network[] = toggle(search.network, facet.id, on)
              update({ network: next })
            }}
          />
        ))}
      </FilterGroup>

      {hasActiveFilters(search) ? (
        <Button
          variant="outline"
          onClick={() => {
            update({
              q: undefined,
              collection: undefined,
              network: undefined,
              min: undefined,
              max: undefined,
            })
          }}
        >
          Limpar filtros
        </Button>
      ) : null}
    </div>
  )
}
