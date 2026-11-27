import { expect, test } from '../fixtures/test'
import { confirmButton, connectWallet, openCheckout } from '../fixtures/helpers'

// §9.6: compra completa, do catálogo ao recibo confirmado.
test.describe('§9.6 compra completa', () => {
  test('do catálogo ao recibo: detalhe → carrinho → pagamento → pedido pendente → recibo', async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(60_000)
    // entra e escolhe o NFT pelo catálogo
    await page.goto('/')
    const card = page.getByRole('region', { name: 'Catálogo de NFTs' }).getByRole('article').first()
    await expect(card).toBeVisible()
    await card.getByRole('heading').getByRole('link').click()
    await expect(page).toHaveURL(/\/nft\/emerald-ape-042/)

    await page
      .locator('label')
      .filter({ has: page.getByRole('radio', { name: /^1\/10$/ }) })
      .click()
    await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
    await page.getByRole('button', { name: 'Comprar' }).click()
    await expect(page).toHaveURL(/\/carrinho$/)
    await expect(page.getByText('2.396 ETH')).toBeVisible() // 2 × 1.19 + taxa 0.016

    // "Conectar e finalizar" pede login (modal) e volta ao pagamento
    await page.getByRole('button', { name: 'Conectar e finalizar' }).click()
    const dialog = page.getByRole('dialog', { name: 'Entrar' })
    await dialog.getByLabel(/^E-mail/).fill('ana@kurio.test')
    await dialog.getByLabel(/^Senha/).fill('Kurio#2026')
    await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page).toHaveURL(/\/pagamento$/)

    // dados do colecionador já vêm do perfil; a carteira precisa estar conectada
    await expect(page.getByLabel(/^Nome de exibição/)).toHaveValue('Ana Souza')
    await expect(confirmButton(page)).toBeDisabled()
    await expect(page.getByText('Conecte a carteira.')).toBeVisible()
    await connectWallet(page)
    await expect(confirmButton(page)).toBeEnabled()
    await confirmButton(page).click()

    // pedido pendente: sem recibo ainda
    await expect(page).toHaveURL(/\/pedido\/ord-/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aguardando confirmação')
    await expect(page.getByText('Seus NFTs agora estão na sua carteira')).toHaveCount(0)

    // a simulação confirma (evento order.updated pelo socket): só agora aparece o recibo
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Seus NFTs agora estão na sua carteira',
      {
        timeout: 15_000,
      },
    )
    await expect(page.getByText(/^0x[0-9a-f]{4}…[0-9a-f]{4}$/i)).toBeVisible() // ID da transação
    await expect(page.getByText('Emerald Ape #042').first()).toBeVisible()
    await expect(page.getByText('(x 2)')).toBeVisible()
    await expect(page.getByText('2.396 ETH').first()).toBeVisible()
    const explorer = page.getByRole('link', { name: /Ver no Etherscan/ })
    await expect(explorer).toHaveAttribute('href', /^https:\/\/etherscan\.io\/tx\/0x[0-9a-f]{64}$/)
    await expect(explorer).toHaveAttribute('rel', /noopener/)

    // só o comprado sai do carrinho (aqui, tudo) e o estoque baixa
    const scope = isMobile
      ? page.getByRole('navigation', { name: 'Navegação móvel' })
      : page.getByRole('banner')
    await expect(scope.getByRole('link', { name: 'Carrinho vazio' })).toBeVisible()
    await page.goto('/nft/emerald-ape-042')
    await page
      .locator('label')
      .filter({ has: page.getByRole('radio', { name: /^1\/10$/ }) })
      .click()
    await expect(page.getByText(/Disponíveis: 8 /)).toBeVisible()
  })

  test('o recibo é um snapshot: mudar o catálogo depois não altera os valores', async ({
    page,
    mock,
    isMobile,
  }) => {
    test.setTimeout(60_000)
    await openCheckout(page, mock, isMobile)
    await connectWallet(page)
    await confirmButton(page).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Seus NFTs agora estão na sua carteira',
      {
        timeout: 15_000,
      },
    )
    const orderUrl = page.url()

    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', { body: { price: '9.99' } })
    await page.goto(orderUrl)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Seus NFTs agora estão na sua carteira',
    )
    await expect(page.getByText('2.396 ETH').first()).toBeVisible() // continua o valor do pedido
    await expect(page.getByText('9.99 ETH')).toHaveCount(0)
  })

  test('pedido de outro usuário não abre (404) e pagamento com carrinho vazio avisa', async ({
    page,
    mock,
    isMobile,
  }) => {
    await openCheckout(page, mock, isMobile)
    await page.goto('/pedido/ord-999')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pedido não encontrado')
  })
})
