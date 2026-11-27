import { getRouteApi } from '@tanstack/react-router'

import type { CatalogPatch, CatalogSearch } from '../catalog-search'

const route = getRouteApi('/')

/**
 * Busca do catálogo (vem da URL) e `update` para mudá-la. Cada mudança é uma navegação
 * (entra no histórico: voltar/avançar restauram o estado) e reinicia a página, exceto se a
 * própria `page` for informada.
 */
export function useCatalogSearch(): {
  search: CatalogSearch
  update: (patch: CatalogPatch) => void
} {
  const search = route.useSearch()
  const navigate = route.useNavigate()

  function update(patch: CatalogPatch): void {
    void navigate({
      search: (previous) => ({ ...previous, ...patch, page: patch.page ?? 1 }),
      hash: 'catalogo',
    })
  }

  return { search, update }
}
