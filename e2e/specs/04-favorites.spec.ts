import type { Page } from '@playwright/test'

import { expect, test } from '../fixtures/test'
import { expectSignedIn, loginForm, signInAndWait } from '../fixtures/helpers'

// §9.4: favoritos, incluindo falha de mutation (rollback) e recuperação do estado.
function cardHeart(page: Page, index: number) {
  return page
    .getByRole('region', { name: 'Catálogo de NFTs' })
    .getByRole('article')
    .nth(index)
    .getByRole('button', { name: /^Favoritar/ })
}

test.describe('§9.4 favoritos', () => {
  test('visitante é levado ao login e, logado, favorita e persiste no refresh', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/')
    const link = page
      .getByRole('region', { name: 'Catálogo de NFTs' })
      .getByRole('article')
      .first()
      .getByRole('button', { name: /entre para favoritar/ })
    await link.click()
    await expect(page.getByRole('dialog', { name: 'Entrar' })).toBeVisible()

    const form = loginForm(page)
    await form.getByLabel(/^E-mail/).fill('ana@kurio.test')
    await form.getByLabel(/^Senha/).fill('Kurio#2026')
    await form.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page).toHaveURL(/\/$/)
    await expectSignedIn(page, isMobile)

    await cardHeart(page, 0).click()
    await expect(cardHeart(page, 0)).toHaveAttribute('aria-pressed', 'true')
    await expect(cardHeart(page, 0)).toBeEnabled() // mutation terminou (o botão fica desabilitado enquanto corre)
    await page.reload()
    await expect(cardHeart(page, 0)).toHaveAttribute('aria-pressed', 'true')

    // desfavoritar também persiste
    await cardHeart(page, 0).click()
    await expect(cardHeart(page, 0)).toHaveAttribute('aria-pressed', 'false')
    await expect(cardHeart(page, 0)).toBeEnabled()
    await page.reload()
    await expect(cardHeart(page, 0)).toHaveAttribute('aria-pressed', 'false')
  })

  test('detalhe: botão Favoritar alterna e acompanha o catálogo', async ({ page, isMobile }) => {
    await signInAndWait(page, 'ana@kurio.test', isMobile)
    await page.goto('/nft/emerald-ape-042')
    // o botão do detalhe (os corações dos cards "Mais desta coleção" têm o nome do NFT)
    const button = page.getByRole('button').filter({ hasText: /^Favorit(ar|ado)$/ })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(button).toHaveText('Favoritado')
  })
})

test.describe('§9.4 favoritos: falha de mutation', () => {
  // rede lenta: dá tempo de ver o estado otimista antes da resposta
  test.use({ scenario: 'slow' })

  test('otimista: muda na hora, volta atrás se a API falhar e recupera na nova tentativa', async ({
    page,
    mock,
    isMobile,
  }) => {
    test.setTimeout(90_000)
    // rede lenta (1,5–3 s por chamada): as esperas precisam de mais folga que os 5 s padrão
    const slowExpect = expect.configure({ timeout: 20_000 })
    await signInAndWait(page, 'ana@kurio.test', isMobile)
    await slowExpect(cardHeart(page, 1)).toBeVisible()
    await mock.call('POST', '/__mock/failures', {
      body: { method: 'PUT', match: '/api/me/favorites', status: 503, times: 1 },
    })

    await cardHeart(page, 1).click()
    // otimista: o coração já está marcado enquanto a API ainda não respondeu
    await slowExpect(cardHeart(page, 1)).toHaveAttribute('aria-pressed', 'true')
    // falha: rollback + aviso
    await slowExpect(page.getByText('Não foi possível atualizar seus favoritos')).toBeVisible()
    await slowExpect(cardHeart(page, 1)).toHaveAttribute('aria-pressed', 'false')
    await slowExpect(cardHeart(page, 1)).toBeEnabled()

    // nova tentativa funciona e persiste
    await cardHeart(page, 1).click()
    await slowExpect(cardHeart(page, 1)).toHaveAttribute('aria-pressed', 'true')
    await slowExpect(cardHeart(page, 1)).toBeEnabled()
    await page.reload()
    await slowExpect(cardHeart(page, 1)).toHaveAttribute('aria-pressed', 'true')
  })
})
