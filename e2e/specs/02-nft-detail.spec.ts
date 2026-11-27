import type { Page } from '@playwright/test'

import { NftPageSchema } from '../../src/contracts'
import { expect, test } from '../fixtures/test'
import { waitForSocket } from '../fixtures/helpers'

// §9.2: acesso direto ao detalhe, NFT inexistente, edição indisponível e limite de quantidade.
const EMERALD = '/nft/emerald-ape-042'

async function chooseEdition(page: Page, label: string): Promise<void> {
  await page
    .locator('label')
    .filter({ has: page.getByRole('radio', { name: new RegExp(`^${label}(?: esgotada)?$`) }) })
    .click()
}

test.describe('§9.2 detalhe do NFT', () => {
  test('acesso direto mostra título, preço, galeria e relacionados', async ({ page }) => {
    await page.goto(EMERALD)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Emerald Ape #042')
    await expect(page).toHaveTitle('Emerald Ape #042 · Kurio')
    await expect(page.getByText('1.19 ETH').first()).toBeVisible()
    await expect(page.getByText('ID do token:')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Você está em' })).toContainText(
      'Emerald Ape #042',
    )
    await expect(page.getByRole('region', { name: 'Mais desta coleção' })).toBeVisible()
    // meta description do NFT
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Emerald Ape/)
  })

  test('galeria: miniaturas operáveis por teclado trocam a imagem', async ({ page }) => {
    await page.goto(EMERALD)
    const thumbs = page.getByRole('list', { name: 'Miniaturas' }).getByRole('button')
    await expect(thumbs).toHaveCount(4)
    await expect(thumbs.first()).toHaveAttribute('aria-pressed', 'true')

    const second = page.getByRole('button', { name: 'Ver imagem 2 de 4' })
    await second.focus()
    await page.keyboard.press('Enter')
    await expect(second).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('img', { name: /imagem 2 de 4/ })).toBeVisible()
  })

  test('NFT inexistente e rota inexistente mostram 404 do app', async ({ page }) => {
    await page.goto('/nft/nao-existe')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('NFT não encontrado')
    await page.getByRole('link', { name: 'Voltar ao início' }).click()
    await expect(page).toHaveURL(/\/$/)

    await page.goto('/rota-inexistente')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página não encontrada')
    // o template continua: header e footer
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()
  })

  test('edição esgotada: rádio desabilitado, aviso em texto e compra bloqueada', async ({
    page,
    mock,
  }) => {
    await mock.start('/')
    const all = NftPageSchema.parse((await mock.get('/api/nfts?pageSize=48')).body)
    const soldOut = all.items.find((nft) =>
      nft.editions.every((edition) => edition.available === 0),
    )
    expect(soldOut).toBeDefined()

    await page.goto(`/nft/${soldOut?.id ?? ''}`)
    await expect(page.getByRole('radio', { name: /^1\/10 esgotada$/ })).toBeDisabled()
    await expect(page.getByText('Esta edição está esgotada.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Comprar' })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Aumentar quantidade' })).toBeDisabled()
  })

  test('limite de quantidade: disponibilidade da edição e teto por compra', async ({ page }) => {
    await page.goto(EMERALD)
    const more = page.getByRole('button', { name: 'Aumentar quantidade' })
    const less = page.getByRole('button', { name: 'Diminuir quantidade' })
    const group = page.getByRole('group', { name: 'Quantidade' })

    // edição 1/1 tem 1 unidade: não dá para aumentar
    await chooseEdition(page, '1/1')
    await expect(more).toBeDisabled()
    await expect(less).toBeDisabled()

    // edição 1/10 tem 10 unidades: sobe até o teto e para
    await chooseEdition(page, '1/10')
    for (let click = 0; click < 9; click += 1) await more.click()
    await expect(group.getByRole('status')).toHaveText('10')
    await expect(more).toBeDisabled()
    await expect(page.getByText(/limite de 10 por compra/)).toBeVisible()
    await less.click()
    await expect(group.getByRole('status')).toHaveText('9')
  })

  test('comprar adiciona ao carrinho e vai para o carrinho', async ({ page, isMobile }) => {
    await page.goto(EMERALD)
    await chooseEdition(page, '1/10')
    await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
    await page.getByRole('button', { name: 'Comprar' }).click()

    await expect(page).toHaveURL(/\/carrinho$/)
    const scope = isMobile
      ? page.getByRole('navigation', { name: 'Navegação móvel' })
      : page.getByRole('banner')
    await expect(scope.getByRole('link', { name: 'Carrinho, 2 itens' })).toBeVisible()
  })

  test('disponibilidade muda enquanto o usuário decide: a tela se ajusta em tempo real e a compra segue', async ({
    page,
    mock,
  }) => {
    await page.goto(EMERALD)
    await chooseEdition(page, '1/10')
    for (let click = 0; click < 2; click += 1) {
      await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
    }
    await expect(page.getByRole('group', { name: 'Quantidade' }).getByRole('status')).toHaveText(
      '3',
    )
    await waitForSocket(mock)

    // a edição fica com 1 unidade no servidor: o evento (socket) ajusta limite e quantidade
    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', {
      body: { available: { 'ed-1-10': 1 } },
    })
    await expect(page.getByText(/Disponíveis: 1 /)).toBeVisible()
    await expect(page.getByRole('group', { name: 'Quantidade' }).getByRole('status')).toHaveText(
      '1',
    )
    await expect(page.getByRole('button', { name: 'Aumentar quantidade' })).toBeDisabled()

    await page.getByRole('button', { name: 'Comprar' }).click()
    await expect(page).toHaveURL(/\/carrinho$/)
  })
})
