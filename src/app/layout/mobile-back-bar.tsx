import { useRouter, useRouterState } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { CONTAINER_CLASS } from '@/shared/components/page-container'

/** Páginas mobile sem barra de voltar: a home e as telas de entrada (só o logo). */
const WITHOUT_BACK = ['/', '/entrar', '/cadastro']

/**
 * Botão "Voltar" do mobile (o header some). Volta no histórico; em acesso direto ou no recibo,
 * vai para o início.
 * Escondido a partir de `lg`, onde o header cobre a navegação.
 */
export function MobileBackBar() {
  const router = useRouter()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  if (WITHOUT_BACK.includes(pathname)) return null

  return (
    <div className="lg:hidden">
      <div className={`${CONTAINER_CLASS} pt-4`}>
        <Button
          variant="outline"
          size="icon"
          aria-label="Voltar"
          onClick={() => {
            // Compra concluída: voltar pelo histórico cairia em /pagamento, que redireciona ao pedido.
            const finished = pathname.startsWith('/pedido')
            if (!finished && router.history.canGoBack()) router.history.back()
            else void router.navigate({ to: '/' })
          }}
        >
          <ChevronLeft />
        </Button>
      </div>
    </div>
  )
}
