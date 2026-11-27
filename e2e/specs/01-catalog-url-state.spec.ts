import { NftPageSchema } from '../../src/contracts'
import { expect, test } from '../fixtures/test'
import { CatalogPage } from '../pages/catalog.page'

// §9.1: busca, filtros combinados, ordenação, paginação e restauração pelo histórico.
test.describe('§9.1 catálogo: estado na URL', () => {
  let catalog: CatalogPage

  test.beforeEach(({ page, isMobile }) => {
    catalog = new CatalogPage(page, isMobile)
  })

  test('abre com 9 NFTs, contador e hero com título', async ({ page }) => {
    await catalog.goto()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/futuro\s+da arte digital/i)
    await expect(catalog.cards).toHaveCount(9)
    await expect(catalog.status).toHaveText('36 NFTs encontrados')
    // URL limpa: os padrões não aparecem
    expect(new URL(page.url()).search).toBe('')
  })

  test('busca vai para a URL e filtra', async ({ page }) => {
    await catalog.goto()
    await catalog.search('Emerald')
    await expect(page).toHaveURL(/[?&]q=Emerald/)
    await expect(catalog.cards.first()).toContainText('Emerald Ape #042')
    await expect
      .poll(async () => (await catalog.names()).every((name) => name.includes('Emerald')))
      .toBe(true)
  })

  test('desktop: X fecha a busca, limpa o termo e a lupa abre de novo', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a busca do mobile fica sempre visível, sem botão de fechar')
    await catalog.goto()
    await catalog.search('Emerald')
    await expect(page).toHaveURL(/[?&]q=Emerald/)

    await catalog.searchBar.getByRole('button', { name: 'Fechar busca' }).click()
    await expect(catalog.searchBar).toBeHidden()
    expect(new URL(page.url()).search).toBe('')
    await expect(catalog.status).toHaveText('36 NFTs encontrados')

    await catalog.openSearch()
    await expect(catalog.searchBar.getByRole('searchbox')).toHaveValue('')
  })

  test('filtros combinam, reiniciam a paginação e sobrevivem ao refresh', async ({
    page,
    mock,
  }) => {
    await catalog.goto()
    await catalog.goToPage(2)
    await expect(page).toHaveURL(/page=2/)

    await catalog.toggleFilter('Arte digital')
    await expect(page).not.toHaveURL(/page=/) // voltou para a página 1
    await catalog.toggleFilter('Ethereum')
    await expect(page).toHaveURL(/collection=.*arte-digital/)
    await expect(page).toHaveURL(/network=.*ethereum/)

    // total esperado: a própria API simulada responde pelos mesmos filtros
    const expected = NftPageSchema.parse(
      (await mock.get('/api/nfts?collection[]=arte-digital&network[]=ethereum')).body,
    ).total
    expect(expected).toBeGreaterThan(0)
    expect(expected).toBeLessThan(36)
    const label = `${expected.toString()} ${expected === 1 ? 'NFT encontrado' : 'NFTs encontrados'}`
    await expect(catalog.status).toHaveText(label)

    await page.reload()
    await expect(catalog.status).toHaveText(label)
    const filters = await catalog.openFilters()
    await expect(filters.getByRole('checkbox', { name: /^Arte digital/ })).toBeChecked()
    await expect(filters.getByRole('checkbox', { name: /^Ethereum/ })).toBeChecked()
  })

  test('ordenação por preço vai para a URL', async ({ page }) => {
    await catalog.goto()
    await catalog.sortBy('Menor preço')
    await expect(page).toHaveURL(/sort=price_asc/)
    await expect.poll(async () => (await catalog.prices())[0]).toBe(0.39)
    const ascending = await catalog.prices()
    expect(ascending).toEqual([...ascending].sort((a, b) => a - b))

    await catalog.sortBy('Maior preço')
    await expect.poll(async () => (await catalog.prices())[0]).toBe(12.38)
  })

  test('paginação por links reais e o histórico restaura cada estado', async ({ page }) => {
    await catalog.goto()
    const firstPage = await catalog.names()

    await catalog.goToPage(2)
    await expect(page).toHaveURL(/page=2/)
    await expect(catalog.region.getByRole('link', { name: 'Página 2' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect.poll(() => catalog.names()).not.toEqual(firstPage)

    await page.goBack()
    await expect.poll(() => catalog.names()).toEqual(firstPage)
    expect(new URL(page.url()).searchParams.has('page')).toBe(false)

    await page.goForward()
    await expect(page).toHaveURL(/page=2/)
  })

  test('abas "Em alta" e "Novos lançamentos"', async ({ page }) => {
    await catalog.goto()
    await catalog.openView('Em alta')
    await expect(page).toHaveURL(/view=trending/)
    await expect(catalog.status).toHaveText('12 NFTs encontrados')
    await catalog.openView('Novos lançamentos')
    await expect(catalog.status).toHaveText('8 NFTs encontrados')
    await catalog.openView('Todos os NFTs')
    await expect(catalog.status).toHaveText('36 NFTs encontrados')
  })

  test('sem resultados: estado vazio com saída; parâmetros inválidos caem no padrão', async ({
    page,
  }) => {
    await catalog.goto('?q=zzz-inexistente')
    await expect(catalog.region.getByText('Nenhum NFT encontrado')).toBeVisible()
    // o botão existe no estado vazio e na lateral (desktop); qualquer um limpa
    await catalog.region.getByRole('button', { name: 'Limpar filtros' }).first().click()
    await expect(catalog.cards).toHaveCount(9)

    await catalog.goto('?sort=foo&page=abc&view=x')
    await expect(catalog.cards).toHaveCount(9)
    expect(new URL(page.url()).search).toBe('')
  })

  test('link de coleção do rodapé abre o catálogo já filtrado', async ({ page }) => {
    await catalog.goto()
    await page.getByRole('contentinfo').getByRole('link', { name: 'Música' }).click()
    await expect(page).toHaveURL(/collection=.*musica/)
    await expect(catalog.status).toHaveText('5 NFTs encontrados')
  })

  test('cada card leva ao NFT (link rastreável com nome acessível)', async ({ page }) => {
    await catalog.goto()
    await catalog.cards.first().getByRole('heading').getByRole('link').click()
    await expect(page).toHaveURL(/\/nft\/[a-z0-9-]+$/)
  })
})
