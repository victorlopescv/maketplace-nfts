import { ErrorState } from '@/shared/components/error-state'
import { Skeleton } from '@/shared/components/skeleton'

import { useProfile } from './api'
import { AvatarEditor } from './components/avatar-editor'
import { PasswordForm } from './components/password-form'
import { ProfileForm } from './components/profile-form'

/** Perfil do colecionador: dados, avatar e senha. */
export function ProfilePage() {
  const query = useProfile()

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-xl font-bold">Perfil do colecionador</h1>
      {query.status === 'pending' ? (
        <div aria-busy="true" aria-label="Carregando perfil" className="flex flex-col gap-4">
          <Skeleton className="h-16 w-64" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      ) : null}
      {query.status === 'error' ? (
        <ErrorState
          error={query.error}
          onRetry={() => {
            void query.refetch()
          }}
        />
      ) : null}
      {query.status === 'success' ? (
        <>
          <AvatarEditor profile={query.data} />
          <ProfileForm profile={query.data} />
          <PasswordForm />
        </>
      ) : null}
    </div>
  )
}
