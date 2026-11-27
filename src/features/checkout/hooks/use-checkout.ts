import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm, type UseFormReturn } from 'react-hook-form'
import type { z } from 'zod'

import { BuyerSchema, type Network, type Quote, type Wallet } from '@/contracts'
import { useCart, useCartQuote } from '@/features/cart'
import { useProfile } from '@/features/profile'
import { useWallets } from '@/features/wallets'
import { isApiError } from '@/shared/api/api-error'
import { checkoutAttempt } from '@/shared/session/checkout-attempt'
import { useSession } from '@/shared/session/use-session'

import { useCreateOrder } from '../api'
import { submitMessage } from '../checkout-messages'
import { checkoutDraft, type BuyerDraft } from '../draft-store'

type BuyerInput = z.input<typeof BuyerSchema>
type BuyerOutput = z.output<typeof BuyerSchema>

const BLOCKING: readonly Quote['issues'][number]['type'][] = ['OUT_OF_STOCK', 'EDITION_UNAVAILABLE']
const EMPTY_BUYER: BuyerDraft = {
  displayName: '',
  username: '',
  email: '',
  profileName: '',
  note: '',
}

/** O que ainda impede de confirmar a compra, em frases para o usuário. */
function pendingSteps(args: {
  wallet: Wallet | null
  network: Network
  blocking: boolean
  needsAck: boolean
}): string[] {
  const steps: string[] = []
  if (!args.wallet) steps.push('Cadastre uma carteira.')
  else if (args.wallet.connection !== 'connected') steps.push('Conecte a carteira.')
  else if (args.wallet.network !== args.network) steps.push('Escolha a mesma rede da carteira.')
  if (args.blocking) steps.push('Resolva os itens sem estoque no carrinho.')
  if (args.needsAck && !args.blocking) steps.push('Confirme que revisou os valores.')
  return steps
}

export type CheckoutModel = {
  cart: ReturnType<typeof useCart>
  wallets: ReturnType<typeof useWallets>
  quote: ReturnType<typeof useCartQuote>
  form: UseFormReturn<BuyerInput, unknown, BuyerOutput>
  saveDraft: () => void
  submit: (event?: React.BaseSyntheticEvent) => Promise<void>
  selectedWallet: Wallet | null
  selectWallet: (walletId: string) => void
  network: Network
  selectNetwork: (network: Network) => void
  issues: Quote['issues']
  blocking: boolean
  requiresAck: boolean
  acknowledged: boolean
  acknowledge: (checked: boolean) => void
  pending: string[]
  canSubmit: boolean
  isSubmitting: boolean
  submitError: string | null
}

/**
 * Estado do pagamento: formulário do colecionador (com rascunho), carteira e rede, cotação,
 * revisão obrigatória quando os valores mudam e envio idempotente. A página só compõe a tela.
 */
export function useCheckout(): CheckoutModel {
  const userId = useSession()?.userId ?? ''
  const navigate = useNavigate()
  const cart = useCart()
  const profile = useProfile()
  const wallets = useWallets()
  const create = useCreateOrder()

  const [walletChoice, setWalletChoice] = useState<string | null>(null)
  const [networkChoice, setNetworkChoice] = useState<Network | null>(null)
  const [ackedQuoteId, setAckedQuoteId] = useState<string | null>(null)
  const [reviewNeeded, setReviewNeeded] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const walletList = wallets.data?.items
  const selectedWallet =
    walletList?.find((wallet) => wallet.id === walletChoice) ?? walletList?.[0] ?? null
  const network = networkChoice ?? selectedWallet?.network ?? 'ethereum'
  const quote = useCartQuote(network)

  const initial = useMemo<BuyerDraft | undefined>(() => {
    const draft = checkoutDraft.get(userId)
    if (draft) return draft
    if (!profile.data || !walletList) return undefined
    const primary = walletList.find((wallet) => wallet.role === 'primary')
    return {
      displayName: profile.data.displayName,
      username: profile.data.username,
      email: profile.data.email,
      profileName: primary?.profileName ?? profile.data.displayName,
      note: '',
    }
  }, [userId, profile.data, walletList])

  const form = useForm<BuyerInput, unknown, BuyerOutput>({
    resolver: zodResolver(BuyerSchema),
    defaultValues: EMPTY_BUYER,
    ...(initial ? { values: initial } : {}),
  })

  /** Rascunho a cada edição do usuário (não na montagem, para não sobrescrever o existente). */
  function saveDraft(): void {
    if (!userId) return
    const values = form.getValues()
    checkoutDraft.set(userId, { ...values, note: values.note ?? '' })
  }

  const goToOrder = (orderId: string): void => {
    void navigate({ to: '/pedido/$orderId', params: { orderId } })
  }

  // Recuperação: compra enviada e sem resposta (refresh, queda) é reenviada com a MESMA chave.
  const recovered = useRef(false)
  useEffect(() => {
    if (!userId || recovered.current) return
    recovered.current = true
    const attempt = checkoutAttempt.get(userId)
    if (!attempt) return
    if (attempt.orderId) {
      void navigate({ to: '/pedido/$orderId', params: { orderId: attempt.orderId } })
      return
    }
    create.mutate(attempt.body, {
      onSuccess: (order) => {
        void navigate({ to: '/pedido/$orderId', params: { orderId: order.id } })
      },
    })
  }, [userId, navigate, create])

  const issues = quote.data?.issues ?? []
  const blocking = issues.some((issue) => BLOCKING.includes(issue.type))
  const requiresAck = reviewNeeded || issues.length > 0
  const quoteId = quote.data?.quoteId ?? null
  const acknowledged = quoteId !== null && ackedQuoteId === quoteId
  const walletReady =
    selectedWallet?.connection === 'connected' && selectedWallet.network === network

  const canSubmit =
    quote.status === 'success' &&
    walletReady &&
    !blocking &&
    (!requiresAck || acknowledged) &&
    !create.isPending

  const submit = form.handleSubmit((buyer) => {
    if (!canSubmit) return
    setSubmitError(null)
    create.mutate(
      { quoteId: quote.data.quoteId, walletId: selectedWallet.id, network, buyer },
      {
        onSuccess: (order) => {
          checkoutDraft.clear(userId)
          goToOrder(order.id)
        },
        onError: (error) => {
          if (isApiError(error) && error.code === 'QUOTE_OUTDATED') {
            setReviewNeeded(true)
            setAckedQuoteId(null)
          }
          setSubmitError(submitMessage(error))
        },
      },
    )
  })

  return {
    cart,
    wallets,
    quote,
    form,
    saveDraft,
    submit,
    selectedWallet,
    selectWallet: setWalletChoice,
    network,
    selectNetwork: setNetworkChoice,
    issues,
    blocking,
    requiresAck,
    acknowledged,
    acknowledge: (checked) => {
      setAckedQuoteId(checked ? quoteId : null)
    },
    pending: pendingSteps({
      wallet: selectedWallet,
      network,
      blocking,
      needsAck: requiresAck && !acknowledged,
    }),
    canSubmit,
    isSubmitting: create.isPending,
    submitError,
  }
}
