import { expect, type Locator, type Page } from '@playwright/test'

/** Page object do catálogo (Início): expõe intenções; localiza só por role/label. */
export class CatalogPage {
  readonly page: Page
  private readonly isMobile: boolean

  constructor(page: Page, isMobile: boolean) {
    this.page = page
    this.isMobile = isMobile
  }

  get region(): Locator {
    return this.page.getByRole('region', { name: 'Catálogo de NFTs' })
  }

  /** Cards da grade do catálogo (itens de lista); o "NFT em destaque" fica fora da lista. */
  get cards(): Locator {
    return this.region.getByRole('listitem').getByRole('article')
  }

  get status(): Locator {
    return this.region.getByRole('status')
  }

  get sortSelect(): Locator {
    return this.region.getByLabel('Ordenar por')
  }

  /** Nomes dos NFTs da página atual, na ordem. */
  async names(): Promise<string[]> {
    return this.cards.getByRole('heading', { level: 3 }).allInnerTexts()
  }

  async prices(): Promise<number[]> {
    const texts = await this.cards.locator('p', { hasText: 'ETH' }).allInnerTexts()
    return texts.map((text) => Number.parseFloat(text))
  }

  async goto(query = ''): Promise<void> {
    await this.page.goto(`/${query}`)
    // Espera a consulta terminar (com resultados ou vazia), não só o primeiro card.
    await expect(this.status).toHaveText(/\d+ NFTs? encontrados?/)
  }

  /** A barra de busca fica fora da região do catálogo (fixa no topo da página). */
  get searchBar(): Locator {
    return this.page.getByRole('search')
  }

  /** Desktop: o campo só aparece depois do clique na lupa do header; no mobile já está visível. */
  async openSearch(): Promise<void> {
    if (!this.isMobile) await this.page.getByRole('link', { name: 'Buscar NFTs' }).click()
    await expect(this.searchBar.getByRole('searchbox')).toBeVisible()
  }

  async search(term: string): Promise<void> {
    await this.openSearch()
    await this.searchBar.getByRole('searchbox').fill(term)
    await this.searchBar.getByRole('button', { name: 'Buscar' }).click()
  }

  /** Filtros: no desktop ficam na lateral; no mobile, dentro do Sheet "Filtros". */
  async openFilters(): Promise<Locator> {
    if (this.isMobile) {
      await this.page.getByRole('button', { name: 'Filtros' }).click()
      return this.page.getByRole('dialog', { name: 'Filtros' })
    }
    return this.page.getByRole('complementary', { name: 'Filtros do catálogo' })
  }

  async toggleFilter(label: string): Promise<void> {
    const filters = await this.openFilters()
    await filters.getByRole('checkbox', { name: new RegExp(`^${label}`) }).click()
    if (this.isMobile) await this.page.keyboard.press('Escape')
  }

  async sortBy(label: string): Promise<void> {
    await this.sortSelect.selectOption({ label })
  }

  async goToPage(page: number): Promise<void> {
    await this.region.getByRole('link', { name: `Página ${page.toString()}` }).click()
  }

  async openView(label: string): Promise<void> {
    await this.region.getByRole('link', { name: label }).click()
  }
}
