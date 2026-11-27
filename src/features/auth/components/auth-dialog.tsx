import { useRouter } from '@tanstack/react-router'
import { X } from 'lucide-react'
import { useSyncExternalStore } from 'react'

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { safeRedirect } from '@/shared/lib/safe-redirect'

import { authDialog, type AuthMode } from '../auth-dialog-store'
import { LoginForm } from './login-form'
import { RegisterForm } from './register-form'
import { SocialLogins } from './social-logins'

const subscribe = (listener: () => void): (() => void) => authDialog.subscribe(listener)

const TABS: readonly { mode: AuthMode; label: string }[] = [
  { mode: 'login', label: 'Entrar' },
  { mode: 'register', label: 'Criar conta' },
]

const COPY: Record<AuthMode, { title: string; description: string }> = {
  login: {
    title: 'Entrar',
    description: 'Entre para gerenciar sua carteira, coleção e pedidos.',
  },
  register: {
    title: 'Criar perfil de colecionador',
    description: 'Crie sua conta para comprar, favoritar e acompanhar seus pedidos.',
  },
}

/**
 * Login e cadastro em MODAL nos dois displays (layout de referência): no desktop, cartão
 * centralizado sobre a página; no mobile, cobre a tela inteira. Dialog do shadcn/ui (Radix): foco preso, Esc
 * fecha e devolve o foco a quem abriu. Qualquer lugar do app abre por `useAuthPrompt()`.
 */
export function AuthDialog() {
  const state = useSyncExternalStore(subscribe, authDialog.get)
  const router = useRouter()
  const copy = COPY[state.mode]

  function onSuccess(): void {
    const target = state.redirect ? safeRedirect(state.redirect) : undefined
    authDialog.close()
    if (!target) return
    if (target === router.state.location.href) return
    router.history.push(target)
  }

  return (
    <Dialog
      open={state.open}
      onOpenChange={(next) => {
        if (!next) authDialog.close()
      }}
    >
      <DialogContent
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          authDialog.takeReturnFocus()?.focus()
        }}
        className="inset-0 block h-dvh max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none border-0 bg-card p-6 text-card-foreground shadow-none lg:inset-auto lg:top-1/2 lg:left-1/2 lg:h-auto lg:max-h-[94dvh] lg:max-w-md lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-3xl lg:border lg:border-border lg:px-8 lg:py-4 lg:shadow-lg"
      >
        <div className="mx-auto w-full max-w-md">
          <p
            aria-hidden="true"
            className="mb-4 text-center text-2xl font-bold tracking-[0.3em] lg:hidden"
          >
            KURIO
          </p>

          <div role="tablist" aria-label="Entrar ou criar conta" className="mb-5 flex gap-5">
            {TABS.map(({ mode, label }) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={state.mode === mode}
                onClick={() => {
                  authDialog.setMode(mode)
                }}
                className={cn(
                  'inline-flex min-h-11 items-center border-b-2 border-transparent px-1',
                  state.mode === mode ? 'border-orange font-bold text-orange' : 'hover:text-orange',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <DialogTitle className="text-xl leading-[1.4] font-bold">{copy.title}</DialogTitle>
          <DialogDescription className="mt-1 mb-5 leading-[1.6] text-muted-foreground">
            {copy.description}
          </DialogDescription>

          <div role="tabpanel" className="flex flex-col gap-5">
            {state.expired ? (
              <p role="alert" className="rounded-md bg-brown-warm p-3 text-orange">
                Sua sessão expirou. Entre de novo para continuar de onde parou.
              </p>
            ) : null}
            {state.mode === 'login' ? (
              <LoginForm onSuccess={onSuccess} />
            ) : (
              <RegisterForm onSuccess={onSuccess} />
            )}
            <SocialLogins />
          </div>
        </div>

        <DialogClose
          aria-label="Fechar"
          className="absolute top-4 right-4 grid size-11 place-items-center rounded-md text-muted-foreground hover:text-orange"
        >
          <X className="size-5" />
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
