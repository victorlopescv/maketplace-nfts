import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import type { z } from 'zod'

import { Button } from '@/components/ui/button'
import { Network, WalletInputSchema, WalletType, type Wallet, type WalletRole } from '@/contracts'
import { isApiError } from '@/shared/api/api-error'
import { SelectField } from '@/shared/components/select-field'
import { TextField } from '@/shared/components/text-field'
import { applyServerErrors } from '@/shared/lib/apply-server-errors'
import { NETWORK_NAMES, WALLET_TYPE_LABELS } from '@/shared/lib/wallet-labels'

import { useCreateWallet, useUpdateWallet } from '../api'

type Input = z.input<typeof WalletInputSchema>
type Output = z.output<typeof WalletInputSchema>

const FIELDS = [
  'displayName',
  'nickname',
  'profileName',
  'network',
  'address',
  'walletType',
  'email',
  'ensName',
  'referralCode',
  'secondaryRef',
] as const

const NETWORK_OPTIONS = Network.options.map((value) => ({ value, label: NETWORK_NAMES[value] }))
const TYPE_OPTIONS = WalletType.options.map((value) => ({
  value,
  label: WALLET_TYPE_LABELS[value],
}))

function valuesOf(wallet: Wallet): Input {
  return {
    displayName: wallet.displayName,
    nickname: wallet.nickname,
    profileName: wallet.profileName,
    network: wallet.network,
    address: wallet.address,
    walletType: wallet.walletType,
    email: wallet.email,
    ensName: wallet.ensName,
    referralCode: wallet.referralCode,
    ...(wallet.secondaryRef ? { secondaryRef: wallet.secondaryRef } : {}),
  }
}

type WalletFormProps = {
  role: WalletRole
  /** Presente = edição; ausente = cadastro. */
  wallet?: Wallet
  /** Carteira principal: permite "Igual à carteira principal" ao cadastrar a secundária. */
  primary?: Wallet
  onSaved?: () => void
}

/** Cadastro e edição de carteira (campos do layout). Endereço validado conforme a rede. */
export function WalletForm({ role, wallet, primary, onSaved }: WalletFormProps) {
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(WalletInputSchema),
    defaultValues: {
      displayName: '',
      nickname: '',
      profileName: '',
      address: '',
      email: '',
      ensName: '',
      referralCode: '',
    },
    ...(wallet ? { values: valuesOf(wallet) } : {}),
  })
  const create = useCreateWallet()
  const update = useUpdateWallet()
  const { errors } = form.formState
  const pending = create.isPending || update.isPending

  const onSubmit = form.handleSubmit((values) => {
    const callbacks = {
      onSuccess: () => {
        toast.success('Carteira salva.')
        onSaved?.()
      },
      onError: (error: unknown) => {
        if (applyServerErrors(form.setError, FIELDS, error)) return
        toast.error(
          isApiError(error) && error.code === 'WALLET_ROLE_TAKEN'
            ? error.message
            : 'Não foi possível salvar a carteira. Tente de novo.',
        )
      },
    }
    if (wallet) update.mutate({ id: wallet.id, body: values }, callbacks)
    else create.mutate({ ...values, role }, callbacks)
  })

  const roleLabel = role === 'primary' ? 'principal' : 'secundária'

  return (
    <form
      noValidate
      aria-label={`Carteira ${roleLabel}`}
      onSubmit={(event) => {
        void onSubmit(event)
      }}
      className="flex flex-col gap-4"
    >
      {!wallet && role === 'secondary' && primary ? (
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            name="igual-principal"
            className="size-5 accent-orange"
            onChange={(event) => {
              form.reset(event.target.checked ? valuesOf(primary) : undefined)
            }}
          />
          Igual à carteira principal
        </label>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <TextField
          label="Nome de exibição"
          required
          error={errors.displayName?.message}
          {...form.register('displayName')}
        />
        <TextField
          label="Apelido da carteira"
          required
          error={errors.nickname?.message}
          {...form.register('nickname')}
        />
        <SelectField
          label="Rede"
          required
          placeholder="Selecione uma rede"
          options={NETWORK_OPTIONS}
          error={errors.network?.message}
          {...form.register('network')}
        />
        <TextField
          label="Nome do perfil"
          required
          error={errors.profileName?.message}
          {...form.register('profileName')}
        />
        <TextField
          label="Endereço da carteira"
          required
          placeholder="Endereço da carteira"
          error={errors.address?.message}
          {...form.register('address')}
        />
        <TextField
          label="ENS ou carteira secundária (opcional)"
          error={errors.secondaryRef?.message}
          {...form.register('secondaryRef')}
        />
        <SelectField
          label="Tipo de carteira"
          required
          placeholder="Selecione uma carteira"
          options={TYPE_OPTIONS}
          error={errors.walletType?.message}
          {...form.register('walletType')}
        />
        <TextField
          label="Código de indicação"
          required
          error={errors.referralCode?.message}
          {...form.register('referralCode')}
        />
        <TextField
          label="E-mail"
          type="email"
          required
          error={errors.email?.message}
          {...form.register('email')}
        />
        <TextField
          label="Nome ENS (.eth)"
          required
          hint="Sem o sufixo .eth"
          error={errors.ensName?.message}
          {...form.register('ensName')}
        />
      </div>

      <Button type="submit" className="self-start" disabled={pending}>
        {pending ? 'Salvando…' : 'Salvar carteira'}
      </Button>
    </form>
  )
}
