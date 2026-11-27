import { lazy, Suspense, useState, useSyncExternalStore } from 'react'

import { authDialog } from '../auth-dialog-store'

// O diálogo (react-hook-form, Radix Dialog, formulários) não é necessário para pintar a página:
// só baixa na primeira vez que o usuário o abre. Tira esse peso do caminho crítico do LCP.
const AuthDialog = lazy(() =>
  import('./auth-dialog').then((module) => ({ default: module.AuthDialog })),
)

const subscribe = (listener: () => void): (() => void) => authDialog.subscribe(listener)

/** Ponto único de montagem do modal de login/cadastro (no layout raiz). */
export function AuthDialogHost() {
  const isOpen = useSyncExternalStore(subscribe, () => authDialog.get().open)
  // Depois de aberto uma vez, fica montado: o Radix cuida do fechamento e do retorno do foco.
  const [wasOpened, setWasOpened] = useState(isOpen)
  if (isOpen && !wasOpened) setWasOpened(true)

  if (!wasOpened) return null
  return (
    <Suspense fallback={null}>
      <AuthDialog />
    </Suspense>
  )
}
