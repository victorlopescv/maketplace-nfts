import type { Page } from '@playwright/test'

import { expect, test } from '../fixtures/test'
import { openCheckout, seedGuestCart, EMERALD } from '../fixtures/helpers'

// Regressão visual (enunciado §9): início, detalhe, carrinho e pagamento, em desktop e mobile.
// Dados estáveis: cenário padrão determinístico (PRNG e relógio fixos) e a mesma imagem de placeholder.
// Baselines em `e2e/__screenshots__/<projeto>/`; gere-as na imagem do Playwright (`pnpm test:visual:update`).

/** Espera fontes e imagens: só então a página está estável para a captura. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready)
  await expect
    .poll(() =>
      page.locator('img').evaluateAll((nodes) =>
        nodes.every((node) => node instanceof HTMLImageElement && node.complete && node.naturalWidth > 0),
      ),
    )
    .toBe(true)
  await expect(page.locator('.skeleton')).toHaveCount(0)
}

async function capture(page: Page, name: string): Promise<void> {
  await settle(page)
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true })
}

test.describe('@visual regressão visual', () => {
  test('início', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.getByRole('region', { name: 'Catálogo de NFTs' }).getByRole('article').first(),
    ).toBeVisible()
    await capture(page, 'inicio')
  })

  test('detalhe do NFT', async ({ page }) => {
    await page.goto(`/nft/${EMERALD.nftId}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await capture(page, 'detalhe')
  })

  test('carrinho', async ({ page, mock }) => {
    await seedGuestCart(page, mock, [{ ...EMERALD, quantity: 2 }])
    await page.goto('/carrinho')
    await expect(page.getByRole('list', { name: 'Itens do carrinho' })).toBeVisible()
    await capture(page, 'carrinho')
  })

  test('pagamento', async ({ page, mock, isMobile }) => {
    await openCheckout(page, mock, isMobile)
    await expect(page.getByRole('button', { name: 'Confirmar compra' })).toBeVisible()
    await capture(page, 'pagamento')
  })
})
