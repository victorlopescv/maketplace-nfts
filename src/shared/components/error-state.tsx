import { TriangleAlert } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { isApiError, type ApiErrorCode } from '@/shared/api/api-error'

const MESSAGES: Partial<Record<ApiErrorCode, { title: string; text: string }>> = {
  NETWORK: {
    title: 'Sem conexão',
    text: 'Não conseguimos falar com o servidor. Verifique sua internet e tente de novo.',
  },
  TIMEOUT: {
    title: 'A resposta demorou demais',
    text: 'O servidor não respondeu a tempo. Tente de novo em instantes.',
  },
  UNAVAILABLE: {
    title: 'Serviço indisponível',
    text: 'Tivemos um problema temporário. Tente de novo em instantes.',
  },
  FORBIDDEN: { title: 'Sem permissão', text: 'Você não tem permissão para ver este conteúdo.' },
}

const FALLBACK = { title: 'Algo deu errado', text: 'Não foi possível carregar. Tente de novo.' }

type ErrorStateProps = {
  error: unknown
  /** "Tentar de novo": refaz a consulta. */
  onRetry?: () => void
  className?: string
}

/** Estado de erro de um bloco de dados: mensagem pelo `code` (nunca pelo texto) + nova tentativa. */
export function ErrorState({ error, onRetry, className }: ErrorStateProps) {
  const message = (isApiError(error) ? MESSAGES[error.code] : undefined) ?? FALLBACK
  return (
    <div
      role="alert"
      className={`flex flex-col items-center gap-3 rounded-2xl bg-card p-8 text-center ${className ?? ''}`}
    >
      <TriangleAlert className="size-8 text-orange" aria-hidden="true" />
      <h2 className="text-base font-bold">{message.title}</h2>
      <p className="max-w-prose text-muted-foreground">{message.text}</p>
      {onRetry ? <Button onClick={onRetry}>Tentar de novo</Button> : null}
    </div>
  )
}
