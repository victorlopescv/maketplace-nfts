import { HttpResponse, http } from 'msw'

import { NftListQuerySchema } from '@/contracts'

import { fail } from '../core/errors'
import { getNft, listNfts } from '../services/catalog-service'
import { param } from './guard'
import { API, route } from './route'

/** `collection[]=a&collection[]=b` (Axios) ou `collection=a&collection=b`. */
function allOf(params: URLSearchParams, name: string): string[] | undefined {
  const values = [...params.getAll(`${name}[]`), ...params.getAll(name)]
  return values.length > 0 ? values : undefined
}

function numberOf(params: URLSearchParams, name: string): number | undefined {
  return params.has(name) ? Number(params.get(name)) : undefined
}

function parseListQuery(url: URL) {
  const params = url.searchParams
  const raw: Record<string, unknown> = {
    q: params.get('q') ?? undefined,
    collection: allOf(params, 'collection'),
    network: allOf(params, 'network'),
    priceMin: params.get('priceMin') ?? undefined,
    priceMax: params.get('priceMax') ?? undefined,
    featured: params.has('featured') ? params.get('featured') === 'true' : undefined,
    view: params.get('view') ?? undefined,
    sort: params.get('sort') ?? undefined,
    page: numberOf(params, 'page'),
    pageSize: numberOf(params, 'pageSize'),
  }
  const result = NftListQuerySchema.safeParse(raw)
  if (!result.success) {
    throw fail.validation(
      result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
    )
  }
  return result.data
}

export const nftHandlers = [
  http.get(
    `${API}/nfts`,
    route(({ request }) => HttpResponse.json(listNfts(parseListQuery(new URL(request.url))))),
  ),
  http.get(
    `${API}/nfts/:id`,
    route(({ params }) => HttpResponse.json(getNft(param(params, 'id')))),
  ),
]
