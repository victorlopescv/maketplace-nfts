import type { Page } from '@playwright/test'

import { expect, test } from '../fixtures/test'
import { confirmButton, connectWallet, openCheckout } from '../fixtures/helpers'

// §9.9: alteração de preço/disponibilidade via Socket.IO durante o checkout.
// O evento sai do mock server (`/__mock/nfts/:id`) e chega pelo socket.io-client: a UI nunca é tocada direto.
const PRICE_TOAST = 'Preço de Emerald Ape #042 mudou para 1.25 ETH.'

/** Dá tempo de o socket conectar depois do carregamento (o app não expõe sinal de "conectado"). */
async function waitForSocket(page: Page): Promise<void> {
  await page.waitForTimeout(1000)
}

test.describe('§9.9 tempo real no carrinho e no checkout', () => {
  test('preço muda com o carrinho aberto: resumo atualiza e o usuário é avisado', async ({
    page,
    mock,
    isMobile,
  }) => {
    await openCheckout(page, mock, isMobile)
    await page.goto('/carrinho')
    await expect(page.getByText('2.396 ETH')).toBeVisible()
    await waitForSocket(page)

    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', { body: { price: '1.25' } })

    await expect(page.getByText(PRICE_TOAST)).toBeVisible() // aviso acessível (aria-live)
    await expect(page.getByText('2.516 ETH')).toBeVisible() // 2 × 1.25 + 0.016
    await expect(
      page.getByText(/O preço de Emerald Ape #042 mudou de 1\.19 para 1\.25 ETH/),
    ).toBeVisible()
  })

  test('preço muda durante o checkout: exige nova confirmação antes de comprar', async ({
    page,
    mock,
    isMobile,
  }) => {
    test.setTimeout(60_000)
    await openCheckout(page, mock, isMobile)
    await connectWallet(page)
    await expect(confirmButton(page)).toBeEnabled()
    await waitForSocket(page)

    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', { body: { price: '1.25' } })

    await expect(
      page.getByRole('status').filter({ hasText: /mudou de 1\.19 para 1\.25/ }),
    ).toBeVisible()
    await expect(confirmButton(page)).toBeDisabled() // cotação mudou: precisa revisar
    await expect(page.getByText('Confirme que revisou os valores.')).toBeVisible()

    await page.getByLabel('Revisei as alterações de valores e quero continuar.').check()
    await expect(confirmButton(page)).toBeEnabled()
    await confirmButton(page).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Seus NFTs agora estão na sua carteira',
      {
        timeout: 15_000,
      },
    )
    await expect(page.getByText('2.516 ETH').first()).toBeVisible() // o recibo usa o preço novo, confirmado
  })

  test('edição esgota durante o checkout: a compra é bloqueada com aviso', async ({
    page,
    mock,
    isMobile,
  }) => {
    await openCheckout(page, mock, isMobile)
    await connectWallet(page)
    await waitForSocket(page)

    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', {
      body: { available: { 'ed-1-10': 0 } },
    })

    await expect(page.getByText(/A edição 1\/10 de Emerald Ape #042 esgotou/)).toBeVisible()
    await expect(page.getByText('Resolva os itens sem estoque no carrinho.')).toBeVisible()
    await expect(confirmButton(page)).toBeDisabled()
  })
})

test.describe('§9.9 preço muda ao confirmar (cenário)', () => {
  test.use({ scenario: 'price-change-at-checkout' })

  test('o servidor recusa a cotação antiga (409), mostra a mudança e exige nova confirmação', async ({
    page,
    mock,
    isMobile,
  }) => {
    test.setTimeout(60_000)
    await openCheckout(page, mock, isMobile)
    await connectWallet(page)
    await confirmButton(page).click()

    await expect(page.getByRole('alert').filter({ hasText: 'Os valores mudaram' })).toBeVisible()
    await expect(page).toHaveURL(/\/pagamento$/) // nenhum pedido foi criado
    await expect(confirmButton(page)).toBeDisabled()

    await page.getByLabel('Revisei as alterações de valores e quero continuar.').check()
    await expect(confirmButton(page)).toBeEnabled()
    await confirmButton(page).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Seus NFTs agora estão na sua carteira',
      {
        timeout: 15_000,
      },
    )
    await expect(page.getByText('2.634 ETH').first()).toBeVisible() // 2 × 1.309 + 0.016 (preço +10%)
  })
})

test.describe('§9.9 edição esgota ao confirmar (cenário)', () => {
  test.use({ scenario: 'sold-out-at-checkout' })

  test('a compra não é criada e o usuário é levado a resolver o item', async ({
    page,
    mock,
    isMobile,
  }) => {
    await openCheckout(page, mock, isMobile)
    await connectWallet(page)
    await confirmButton(page).click()

    await expect(page.getByRole('alert').filter({ hasText: 'Os valores mudaram' })).toBeVisible()
    await expect(page).toHaveURL(/\/pagamento$/)
    await expect(page.getByText('Resolva os itens sem estoque no carrinho.')).toBeVisible()
    await expect(confirmButton(page)).toBeDisabled()
  })
})
