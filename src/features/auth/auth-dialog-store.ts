export type AuthMode = 'login' | 'register'

export type AuthDialogState = {
  open: boolean
  mode: AuthMode
  /** Para onde ir depois de entrar (só caminho interno; validado antes de usar). */
  redirect: string | undefined
  /** Abriu porque a sessão expirou: mostra o aviso. */
  expired: boolean
}

const CLOSED: AuthDialogState = { open: false, mode: 'login', redirect: undefined, expired: false }

let state: AuthDialogState = CLOSED
/** Quem tinha o foco ao abrir: o modal abre por estado (sem `Dialog.Trigger`), então devolvemos à mão. */
let returnFocusTo: HTMLElement | null = null
const listeners = new Set<() => void>()

function set(next: AuthDialogState): void {
  state = next
  for (const listener of listeners) listener()
}

/** Estado do modal de login/cadastro (UI efêmera, compatível com `useSyncExternalStore`). */
export const authDialog = {
  get: (): AuthDialogState => state,
  /** Devolve (e esquece) o elemento que abriu o modal. */
  takeReturnFocus(): HTMLElement | null {
    const target = returnFocusTo
    returnFocusTo = null
    return target
  },
  open(options: { mode?: AuthMode; redirect?: string | undefined; expired?: boolean } = {}): void {
    if (!state.open) {
      returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
    }
    set({
      open: true,
      mode: options.mode ?? 'login',
      redirect: options.redirect,
      expired: options.expired ?? false,
    })
  },
  setMode(mode: AuthMode): void {
    set({ ...state, mode, expired: false })
  },
  close(): void {
    set(CLOSED)
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
