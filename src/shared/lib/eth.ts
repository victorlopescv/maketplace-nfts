/**
 * Aritmética de ETH em BigInt wei (18 casas). Valores trafegam como string decimal
 * (`"1.19"`); nunca `number`. Toda conta passa por aqui para manter a precisão exata.
 */
const DECIMALS = 18
const SCALE = 10n ** BigInt(DECIMALS)
const ETH_PATTERN = /^(\d+)(?:\.(\d{1,18}))?$/

/** "1.19" → wei. Lança se o formato for inválido. */
export function toWei(value: string): bigint {
  const match = ETH_PATTERN.exec(value)
  if (!match) throw new Error(`Valor em ETH inválido: ${value}`)
  const whole = match[1] ?? '0'
  const fraction = (match[2] ?? '').padEnd(DECIMALS, '0')
  return BigInt(whole) * SCALE + BigInt(fraction)
}

/** wei → string decimal canônica, sem zeros à direita ("2", "1.19", "26.846"). */
export function fromWei(wei: bigint): string {
  if (wei < 0n) throw new Error('Valor em ETH não pode ser negativo')
  const whole = wei / SCALE
  const fraction = (wei % SCALE).toString().padStart(DECIMALS, '0').replace(/0+$/, '')
  return fraction ? `${whole.toString()}.${fraction}` : whole.toString()
}

export function isEthAmount(value: string): boolean {
  return ETH_PATTERN.test(value)
}

export function addEth(a: string, b: string): string {
  return fromWei(toWei(a) + toWei(b))
}

/** `a - b`; lança se o resultado for negativo. */
export function subEth(a: string, b: string): string {
  return fromWei(toWei(a) - toWei(b))
}

/** `a * quantidade` (quantidade inteira). */
export function mulEth(a: string, quantity: number): string {
  if (!Number.isInteger(quantity) || quantity < 0) throw new Error('Quantidade deve ser inteira')
  return fromWei(toWei(a) * BigInt(quantity))
}

/** `percent`% de `a`, arredondado para baixo no wei (percent inteiro). */
export function percentOfEth(a: string, percent: number): string {
  if (!Number.isInteger(percent) || percent < 0) throw new Error('Percentual deve ser inteiro')
  return fromWei((toWei(a) * BigInt(percent)) / 100n)
}

export function compareEth(a: string, b: string): -1 | 0 | 1 {
  const left = toWei(a)
  const right = toWei(b)
  if (left === right) return 0
  return left < right ? -1 : 1
}

export function sumEth(values: readonly string[]): string {
  return fromWei(values.reduce((total, value) => total + toWei(value), 0n))
}

/** Para a UI: no mínimo `minFraction` casas ("2" → "2.00", "26.846" → "26.846"). */
export function formatEthDisplay(value: string, minFraction = 2): string {
  const [whole = '0', fraction = ''] = value.split('.')
  return `${whole}.${fraction.padEnd(minFraction, '0')}`
}
