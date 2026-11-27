import type { Page } from '@playwright/test'

import { expect, test } from '../fixtures/test'
import { seedGuestCart, waitForSettled } from '../fixtures/helpers'

// §9.12 e §8: skeletons com shimmer durante carregamento lento, feedback de falha e recuperação.
const CLS_BUDGET = 0.1 // orçamento do Core Web Vitals (CLS < 0.1)
const LOGO = 'Kurio, página inicial'

/** Mede o CLS da página: observa `layout-shift` desde o início do carregamento. */
async function trackLayoutShift(page: Page): Promise<() => Promise<number>> {
  await page.addInitScript(() => {
    Reflect.set(window, '__cls', 0)
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const value: unknown = Reflect.get(entry, 'value')
        const recentInput: unknown = Reflect.get(entry, 'hadRecentInput')
        const total: unknown = Reflect.get(window, '__cls')
        if (typeof value === 'number' && typeof total === 'number' && recentInput !== true) {
          Reflect.set(window, '__cls', total + value)
        }
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })
  return () =>
    page.evaluate(() => {
      const total: unknown = Reflect.get(window, '__cls')
      return typeof total === 'number' ? total : 0
    })
}

test.describe('§9.12 skeletons durante carregamento lento', () => {
  test.use({ scenario: 'slow' })

  test('catálogo: skeleton com shimmer, mesmas dimensões do card real e sem salto de layout', async ({
    page,
  }) => {
    test.setTimeout(60_000)
    const readCls = await trackLayoutShift(page)
    await page.goto('/')

    const skeleton = page.locator('#catalogo ul.grid[aria-hidden="true"] > li').first()
    await expect(skeleton).toBeVisible() // aparece enquanto a rede está lenta
    await expect(
      page
        .getByRole('region', { name: 'Catálogo de NFTs' })
        .getByRole('listitem')
        .getByRole('article'),
    ).toHaveCount(0)
    const before = await skeleton.boundingBox()

    const card = page.locator('#catalogo ul.grid:not([aria-hidden]) > li').first()
    await expect(card).toBeVisible({ timeout: 20_000 })
    const after = await card.boundingBox()

    // "Preserve as dimensões do conteúdo": o card real ocupa o mesmo espaço do skeleton
    expect(Math.abs((after?.width ?? 0) - (before?.width ?? 0))).toBeLessThanOrEqual(1)
    expect(Math.abs((after?.height ?? 0) - (before?.height ?? 0))).toBeLessThanOrEqual(2)

    await waitForSettled(page)
    expect(await readCls()).toBeLessThan(CLS_BUDGET)
  })

  test('detalhe e carrinho também mostram skeleton com rótulo acessível', async ({
    page,
    mock,
  }) => {
    test.setTimeout(60_000)
    await page.goto('/nft/emerald-ape-042')
    await expect(page.getByLabel('Carregando NFT')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Emerald Ape #042', {
      timeout: 20_000,
    })

    await seedGuestCart(page, mock, [
      { nftId: 'emerald-ape-042', editionId: 'ed-1-10', quantity: 1 },
    ])
    await page.goto('/carrinho')
    await expect(page.getByLabel('Carregando carrinho')).toBeVisible()
    await expect(page.getByRole('list', { name: 'Itens do carrinho' })).toBeVisible({
      timeout: 20_000,
    })
  })

  test('movimento reduzido: o shimmer para; sem preferência, ele anima', async ({ page }) => {
    const animationOfSkeleton = (): Promise<string> =>
      page.evaluate(() => {
        const element = Array.from(document.querySelectorAll('.skeleton')).find((node) =>
          node.checkVisibility(),
        )
        return element ? getComputedStyle(element, '::after').animationName : 'sem-skeleton'
      })

    await page.goto('/')
    await expect(page.locator('.skeleton:visible').first()).toBeVisible()
    expect(await animationOfSkeleton()).toBe('shimmer')

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(animationOfSkeleton).toBe('none')
  })
})

test.describe('§9.12 falha e nova tentativa', () => {
  test('catálogo: erro com "Tentar de novo", filtros sem skeleton eterno e recuperação', async ({
    page,
    mock,
    isMobile,
  }) => {
    test.setTimeout(60_000)
    await mock.start('/carrinho') // não consulta o catálogo
    await mock.call('POST', '/__mock/failures', {
      body: { method: 'GET', match: '/api/nfts', status: 503, times: 100 },
    })
    await page.getByRole('link', { name: LOGO }).click() // navegação do app (sem recarregar: a falha injetada fica)

    const catalog = page.getByRole('region', { name: 'Catálogo de NFTs' })
    await expect(catalog.getByRole('alert')).toContainText('Serviço indisponível', {
      timeout: 20_000,
    })
    // desktop: os filtros ficam na lateral; mobile: dentro do drawer
    if (isMobile) await catalog.getByRole('button', { name: 'Filtros' }).click()
    const filters = isMobile
      ? page.getByRole('dialog', { name: 'Filtros' })
      : page.getByRole('complementary', { name: 'Filtros do catálogo' })
    await expect(
      filters.getByText('Os filtros ficam indisponíveis enquanto a lista não carrega.'),
    ).toBeVisible()
    if (isMobile) await page.keyboard.press('Escape')
    await expect(page.locator('#catalogo .skeleton')).toHaveCount(0)

    await mock.call('DELETE', '/__mock/failures') // o servidor volta
    await catalog.getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(catalog.getByRole('article').first()).toBeVisible({ timeout: 20_000 })
    await expect(catalog.getByRole('alert')).toHaveCount(0)
  })

  test('detalhe: falha do servidor mostra erro da rota e recupera ao tentar de novo', async ({
    page,
    mock,
  }) => {
    test.setTimeout(60_000)
    await page.goto('/')
    await expect(
      page.getByRole('region', { name: 'Catálogo de NFTs' }).getByRole('article').first(),
    ).toBeVisible()
    await mock.call('POST', '/__mock/failures', {
      body: { method: 'GET', match: '/api/nfts/', status: 503, times: 100 },
    })

    await page
      .getByRole('region', { name: 'Catálogo de NFTs' })
      .getByRole('article')
      .first()
      .getByRole('heading')
      .getByRole('link')
      .click()
    await expect(page.getByRole('alert')).toContainText('Serviço indisponível', { timeout: 20_000 })

    await mock.call('DELETE', '/__mock/failures')
    await page.getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('mutation do carrinho falha: avisa, não altera a tela e funciona na nova tentativa', async ({
    page,
    mock,
  }) => {
    await seedGuestCart(page, mock, [
      { nftId: 'emerald-ape-042', editionId: 'ed-1-10', quantity: 2 },
    ])
    await page.goto('/carrinho')
    const quantity = page.getByRole('group', { name: 'Quantidade' }).getByRole('status')
    await expect(quantity).toHaveText('2')
    await mock.call('POST', '/__mock/failures', {
      body: { method: 'PATCH', match: '/api/cart/items', status: 503, times: 1 },
    })

    await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
    await expect(
      page.getByText('Não foi possível falar com o servidor. Tente de novo.'),
    ).toBeVisible()
    await expect(quantity).toHaveText('2') // a tela não mentiu

    await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
    await expect(quantity).toHaveText('3')
  })
})

test.describe('§9.12 sem conexão', () => {
  test.use({ scenario: 'offline' })

  test('mostra "Sem conexão" com nova tentativa e volta quando a rede volta', async ({
    page,
    mock,
  }) => {
    test.setTimeout(60_000)
    await page.goto('/')
    const catalog = page.getByRole('region', { name: 'Catálogo de NFTs' })
    await expect(catalog.getByRole('alert')).toContainText('Sem conexão', { timeout: 20_000 })

    await mock.post('/__mock/scenario', { body: { id: 'default' } }) // a conexão volta
    await catalog.getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(catalog.getByRole('article').first()).toBeVisible({ timeout: 20_000 })
  })
})
