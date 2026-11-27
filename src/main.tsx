// Primeiro import de todos: a config do zod (jitless, pt-BR) precisa valer antes de qualquer schema.
import '@/contracts/zod-config'

import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { env } from '@/app/env'
import { queryClient } from '@/app/query-client'
import { router } from '@/app/router'
import { markMocksReady, mocksStatus } from '@/shared/api/mocks-ready'
import '@fontsource-variable/roboto-mono'
import '@/styles/globals.css'

// Único lugar que conhece src/mocks. O render não espera o worker; a rede espera `mocksReady`.
if (env.enableMocks) {
  mocksStatus.set('starting')
  void import('@/mocks/enable-mocks')
    .then((module) => module.enableMocks())
    .then(() => {
      mocksStatus.set('ready')
    })
    .catch((error: unknown) => {
      console.error('[mocks] não foi possível iniciar a API simulada', error)
      mocksStatus.set('failed')
    })
    .finally(markMocksReady)
} else {
  markMocksReady()
}

const container = document.getElementById('root')
if (!container) throw new Error('Elemento #root não encontrado')

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
