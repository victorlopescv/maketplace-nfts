import { z } from 'zod'

import { EmailSchema } from './auth'
import { Id, Network, WalletType } from './common'
import { EnsNameSchema } from './profile'

export const WalletRoleSchema = z.enum(['primary', 'secondary'])
export type WalletRole = z.infer<typeof WalletRoleSchema>

const EVM_ADDRESS = /^0x[a-fA-F0-9]{40}$/
const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

/** Campos do formulário de carteira (e do "Perfil do colecionador" do pagamento). */
const walletFields = {
  displayName: z.string().trim().min(2, 'Informe o nome de exibição').max(60),
  nickname: z.string().trim().min(2, 'Informe o apelido da carteira').max(40),
  profileName: z.string().trim().min(2, 'Informe o nome do perfil').max(60),
  network: Network,
  address: z.string().trim(),
  walletType: WalletType,
  email: EmailSchema,
  ensName: EnsNameSchema,
  referralCode: z
    .string()
    .trim()
    .min(3, 'O código de indicação deve ter ao menos 3 caracteres')
    .max(32, 'Código muito longo')
    .regex(/^[A-Za-z0-9-]+$/, 'Use apenas letras, números e hífen'),
  /** "ENS ou carteira secundária (opcional)". */
  secondaryRef: z.string().trim().max(80).optional(),
}

type AddressCheck = { network: Network; address: string }

function validateAddress(value: AddressCheck, ctx: z.RefinementCtx): void {
  const pattern = value.network === 'solana' ? SOLANA_ADDRESS : EVM_ADDRESS
  if (!pattern.test(value.address)) {
    ctx.addIssue({
      code: 'custom',
      path: ['address'],
      message:
        value.network === 'solana'
          ? 'Endereço Solana inválido'
          : 'Endereço inválido (use 0x seguido de 40 caracteres hexadecimais)',
    })
  }
}

export const WalletInputSchema = z.strictObject(walletFields).superRefine(validateAddress)
export type WalletInput = z.input<typeof WalletInputSchema>

export const CreateWalletBodySchema = z
  .strictObject({ ...walletFields, role: WalletRoleSchema })
  .superRefine(validateAddress)
export type CreateWalletBody = z.input<typeof CreateWalletBodySchema>

export const WalletConnectionSchema = z.enum(['connected', 'disconnected'])

export const WalletSchema = z.object({
  id: Id,
  role: WalletRoleSchema,
  displayName: z.string(),
  nickname: z.string(),
  profileName: z.string(),
  network: Network,
  address: z.string(),
  walletType: WalletType,
  email: z.string(),
  ensName: z.string(),
  referralCode: z.string(),
  secondaryRef: z.string().optional(),
  connection: WalletConnectionSchema,
})
export type Wallet = z.infer<typeof WalletSchema>

export const WalletListSchema = z.object({ items: z.array(WalletSchema) })
export type WalletList = z.infer<typeof WalletListSchema>
