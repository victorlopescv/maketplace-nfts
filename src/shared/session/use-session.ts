import { useSyncExternalStore } from 'react'

import { sessionStore, type StoredSession } from './session-store'

const subscribe = (listener: () => void): (() => void) => sessionStore.subscribe(listener)
const getSnapshot = (): StoredSession | null => sessionStore.get()

/** Sessão atual (ou `null`), reativa a login, logout e expiração. */
export function useSession(): StoredSession | null {
  return useSyncExternalStore(subscribe, getSnapshot)
}
