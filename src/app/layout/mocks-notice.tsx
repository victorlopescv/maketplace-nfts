import { useSyncExternalStore } from 'react'

import { mocksStatus } from '@/shared/api/mocks-ready'

const subscribe = (listener: () => void): (() => void) => mocksStatus.subscribe(listener)

/**
 * Aviso quando a API simulada não inicia (o caso comum: abrir o app por IP/hostname em http,
 * onde o navegador bloqueia service workers). Sem isto a tela parece "carregando para sempre".
 */
export function MocksNotice() {
  const status = useSyncExternalStore(subscribe, mocksStatus.get)
  if (status !== 'failed') return null
  return (
    <div role="alert" className="bg-orange px-4 py-3 text-center text-sm font-bold text-brown-dark">
      A API simulada não pôde iniciar neste endereço. Abra o app por{' '}
      <a href="http://localhost:5173" className="underline">
        http://localhost:5173
      </a>{' '}
      (ou por HTTPS): o navegador só permite service workers nesses casos.
    </div>
  )
}
