import { HttpResponse, http } from 'msw'

import { QuoteBodySchema } from '@/contracts'

import { createQuote } from '../services/quote-service'
import { parseBody, resolveCartOwner } from './guard'
import { API, route } from './route'

export const quoteHandlers = [
  http.post(
    `${API}/quotes`,
    route(async ({ request }) => {
      const owner = resolveCartOwner(request)
      const body = await parseBody(request, QuoteBodySchema)
      return HttpResponse.json(createQuote(owner, body.network), { status: 201 })
    }),
  ),
]
