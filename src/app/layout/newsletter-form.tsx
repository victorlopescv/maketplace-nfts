import { useId, useState, type SubmitEvent } from 'react'

import { EmailSchema } from '@/contracts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Feedback = { kind: 'error' | 'success'; message: string }

/**
 * Newsletter do rodapé. Valida o e-mail, mas é honesta: não há serviço de e-mail na demonstração,
 * então o aviso de sucesso diz que nada foi cadastrado.
 */
export function NewsletterForm() {
  const id = useId()
  const [email, setEmail] = useState('')
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  function onSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault()
    if (!EmailSchema.safeParse(email.trim()).success) {
      setFeedback({ kind: 'error', message: 'Informe um e-mail válido.' })
      return
    }
    setFeedback({ kind: 'success', message: 'Simulação: nenhum e-mail foi cadastrado.' })
    setEmail('')
  }

  return (
    <div>
      <h2 className="text-base leading-tight font-bold">Antecipe-se ao próximo lançamento</h2>
      <form onSubmit={onSubmit} noValidate className="mt-3 flex gap-0">
        <Label htmlFor={`${id}-email`} className="sr-only">
          Seu e-mail
        </Label>
        <Input
          id={`${id}-email`}
          type="email"
          name="email"
          autoComplete="email"
          placeholder="digite seu e-mail..."
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
          }}
          aria-invalid={feedback?.kind === 'error'}
          aria-describedby={`${id}-help ${id}-feedback`}
          className="rounded-r-none border-0"
        />
        <Button type="submit" className="rounded-l-none font-bold">
          Enviar
        </Button>
      </form>
      <p id={`${id}-feedback`} role="status" aria-live="polite" className="mt-2 min-h-5 text-xs">
        <span className={feedback?.kind === 'error' ? 'text-red-300' : 'text-orange'}>
          {feedback?.message}
        </span>
      </p>
      <p id={`${id}-help`} className="mt-1 text-xs text-muted-foreground">
        Receba lançamentos selecionados, histórias de criadores e novidades do mercado.
      </p>
    </div>
  )
}
