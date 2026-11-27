import { useRouter } from '@tanstack/react-router'

import { ErrorState } from '@/shared/components/error-state'
import { PageContainer } from '@/shared/components/page-container'

/** Erro de uma rota (loader ou render): mensagem pelo `code` e "Tentar de novo" que refaz a rota. */
export function RouteError({ error }: { error: unknown }) {
  const router = useRouter()
  return (
    <PageContainer className="py-10">
      <ErrorState
        error={error}
        onRetry={() => {
          void router.invalidate()
        }}
      />
    </PageContainer>
  )
}
