export type CouponFixture = { code: string; percent: number; expiresAt: string }

/** `KURIO10` válido; `EXPIRADO` expirado; qualquer outro código é inválido. */
export const COUPONS: readonly CouponFixture[] = [
  { code: 'KURIO10', percent: 10, expiresAt: '2030-12-31T23:59:59.000Z' },
  { code: 'EXPIRADO', percent: 15, expiresAt: '2024-01-01T00:00:00.000Z' },
]
