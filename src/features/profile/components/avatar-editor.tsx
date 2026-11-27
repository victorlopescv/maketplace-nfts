import { User } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import type { Profile } from '@/contracts'
import { AvatarError, prepareAvatar } from '@/shared/lib/avatar'

import { useSetAvatar } from '../api'

/**
 * Avatar: o arquivo é validado e reduzido NO CLIENTE (`prepareAvatar`) e só então enviado. Arquivo
 * que não é imagem, tipo não aceito ou grande demais mostram erro e nada é enviado.
 */
export function AvatarEditor({ profile }: { profile: Profile }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [preparing, setPreparing] = useState(false)
  const setAvatar = useSetAvatar()
  const busy = preparing || setAvatar.isPending

  async function onFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0]
    event.target.value = '' // permite escolher o mesmo arquivo de novo
    if (!file) return
    setError(null)
    setPreparing(true)
    try {
      const dataUrl = await prepareAvatar(file)
      setAvatar.mutate(dataUrl, {
        onSuccess: () => {
          toast.success('Avatar atualizado.')
        },
        onError: () => {
          setError('Não foi possível enviar o avatar. Tente de novo.')
        },
      })
    } catch (failure) {
      setError(failure instanceof AvatarError ? failure.message : 'Não foi possível ler a imagem.')
    } finally {
      setPreparing(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <p id="avatar-titulo" className="font-medium">
        Avatar
      </p>
      <div className="flex items-center gap-4" role="group" aria-labelledby="avatar-titulo">
        <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-brown-warm">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt="Seu avatar"
              width={64}
              height={64}
              className="size-full object-cover"
            />
          ) : (
            <User className="size-7 text-muted-foreground" aria-label="Sem avatar" role="img" />
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          name="avatar"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Escolher imagem do avatar"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            void onFile(event)
          }}
        />
        <Button
          type="button"
          disabled={busy}
          onClick={() => {
            inputRef.current?.click()
          }}
        >
          {busy ? 'Enviando…' : 'Alterar'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={busy || !profile.avatarUrl}
          onClick={() => {
            setError(null)
            setAvatar.mutate(null, {
              onSuccess: () => {
                toast.success('Avatar removido.')
              },
            })
          }}
        >
          Remover
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  )
}
