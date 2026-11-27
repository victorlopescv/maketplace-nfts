import type { Page } from '@playwright/test'

import { expect, test } from '../fixtures/test'
import { loginForm, seedGuestCart } from '../fixtures/helpers'

// §9.5: carrinho, quantidades, remoção, cupom e persistência após refresh/login.
const EMERALD_1_10 = { nftId: 'emerald-ape-042', editionId: 'ed-1-10', quantity: 2 }

function summary(page: Page) {
  return page.getByRole('complementary', { name: 'Resumo da carteira' })
}

test.describe('§9.5 carrinho', () => {
  test('lista o item e o resumo vem da cotação da API (BigInt, sem erro de float)', async ({
    page,
    mock,
  }) => {
    await seedGuestCart(page, mock, [EMERALD_1_10])
    await page.goto('/carrinho')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Carrinho de NFTs')
    await expect(
      page.getByRole('list', { name: 'Itens do carrinho' }).getByRole('listitem'),
    ).toHaveCount(1)
    await expect(page.getByText('Emerald Ape #042').first()).toBeVisible()

    // 2 × 1.19 = 2.38 · taxa 0.016 · total 2.396
    const totals = summary(page)
    await expect(totals).toContainText('2.38 ETH')
    await expect(totals).toContainText('(-) 0.00 ETH')
    await expect(totals).toContainText('0.016 ETH')
    await expect(totals).toContainText('2.396 ETH')
  })

  test('alterar quantidade atualiza item, resumo e selo; remover leva ao estado vazio', async ({
    page,
    mock,
    isMobile,
  }) => {
    await seedGuestCart(page, mock, [EMERALD_1_10])
    await page.goto('/carrinho')
    await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
    await expect(page.getByRole('group', { name: 'Quantidade' }).getByRole('status')).toHaveText(
      '3',
    )
    await expect(summary(page)).toContainText('3.57 ETH') // 3 × 1.19
    const scope = isMobile
      ? page.getByRole('navigation', { name: 'Navegação móvel' })
      : page.getByRole('banner')
    await expect(scope.getByRole('link', { name: 'Carrinho, 3 itens' })).toBeVisible()

    await page.getByRole('button', { name: 'Remover Emerald Ape #042 do carrinho' }).click()
    await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
    await expect(scope.getByRole('link', { name: 'Carrinho vazio' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Explorar NFTs' })).toBeVisible()
  })

  test('limite: não passa da disponibilidade da edição', async ({ page, mock }) => {
    await seedGuestCart(page, mock, [
      { nftId: 'emerald-ape-042', editionId: 'ed-1-1', quantity: 1 },
    ])
    await page.goto('/carrinho')
    await expect(page.getByRole('button', { name: 'Aumentar quantidade' })).toBeDisabled()
  })

  test('cupom: inválido, expirado e válido; remover volta ao total sem desconto', async ({
    page,
    mock,
  }) => {
    await seedGuestCart(page, mock, [EMERALD_1_10])
    await page.goto('/carrinho')
    const code = page.getByLabel('Código promocional')

    await code.fill('NAOEXISTE')
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Cupom inválido.' })).toBeVisible()
    await expect(code).toHaveAttribute('aria-invalid', 'true')

    await code.fill('EXPIRADO')
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Este cupom expirou.' })).toBeVisible()

    await code.fill('kurio10')
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByText('KURIO10')).toBeVisible()
    // subtotal 2.38 · desconto 10% = 0.238 · taxa 0.016 · total 2.158
    await expect(summary(page)).toContainText('(-) 0.238 ETH')
    await expect(summary(page)).toContainText('2.158 ETH')

    await page.reload() // o cupom é do servidor: sobrevive ao refresh
    await expect(summary(page)).toContainText('2.158 ETH')

    await page.getByRole('button', { name: 'Remover cupom' }).click()
    await expect(summary(page)).toContainText('2.396 ETH')
  })

  test('persiste no refresh e os itens do visitante sobrevivem ao login', async ({
    page,
    mock,
    isMobile,
  }) => {
    await seedGuestCart(page, mock, [EMERALD_1_10])
    await page.goto('/carrinho')
    await page.reload()
    await expect(page.getByText('Emerald Ape #042').first()).toBeVisible()

    // "Conectar e finalizar" exige conta: o login traz o carrinho junto
    await page.getByRole('button', { name: 'Conectar e finalizar' }).click()
    await expect(page.getByRole('dialog', { name: 'Entrar' })).toBeVisible()
    const form = loginForm(page)
    await form.getByLabel(/^E-mail/).fill('ana@kurio.test')
    await form.getByLabel(/^Senha/).fill('Kurio#2026')
    await form.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page).toHaveURL(/\/pagamento$/)

    await page.goto('/carrinho')
    await expect(page.getByText('Emerald Ape #042').first()).toBeVisible()
    await expect(summary(page)).toContainText('2.396 ETH')
    const scope = isMobile
      ? page.getByRole('navigation', { name: 'Navegação móvel' })
      : page.getByRole('banner')
    await expect(scope.getByRole('link', { name: 'Carrinho, 2 itens' })).toBeVisible()
  })

  test('item esgotado bloqueia a finalização e pede para remover', async ({ page, mock }) => {
    await seedGuestCart(page, mock, [EMERALD_1_10])
    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', {
      body: { available: { 'ed-1-10': 0 } },
    })
    await page.goto('/carrinho')
    await expect(page.getByText('Esta edição esgotou. Remova o item para continuar.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Conectar e finalizar' })).toBeDisabled()
  })
})
