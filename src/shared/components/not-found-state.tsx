import { Link } from '@tanstack/react-router'

import { Button } from '@/components/ui/button'

import { PageContainer } from './page-container'

type NotFoundStateProps = { title?: string; text?: string }

/** Página não encontrada (rota inexistente ou recurso que não existe). */
export function NotFoundState({
  title = 'Página não encontrada',
  text = 'O endereço pode ter mudado ou nunca ter existido.',
}: NotFoundStateProps) {
  return (
    <PageContainer className="flex flex-col items-center gap-4 py-20 text-center">
      <p aria-hidden="true" className="text-5xl font-bold text-orange">
        404
      </p>
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="max-w-prose text-muted-foreground">{text}</p>
      <Button asChild>
        <Link to="/">Voltar ao início</Link>
      </Button>
    </PageContainer>
  )
}
