import AxeBuilder from '@axe-core/playwright'

import { expectCartBadge } from '../fixtures/helpers'
import { expect, test } from '../fixtures/test'

// Template compartilhado (header, footer, <main>, <title>): vale para TODAS as páginas.
test.describe('template: semântica, SEO e navegação', () => {
  test('landmarks, idioma, title e meta description', async ({ page, mock, isMobile }) => {
    await mock.start('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
    await expect(page).toHaveTitle('Kurio: mercado de NFTs')
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /NFTs/)
    // mobile: o header some (busca e voltar assumem o topo); o banner é do desktop
    if (!isMobile) await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('main')).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()
    // um único title e uma única description (o HeadContent não duplica)
    await expect(page.locator('head title')).toHaveCount(1)
    await expect(page.locator('meta[name="description"]')).toHaveCount(1)
  })

  test('cada rota define o próprio title e noindex nas privadas', async ({ page, mock }) => {
    await mock.start('/carrinho')
    await expect(page).toHaveTitle('Carrinho · Kurio')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await page.goto('/nft/emerald-ape-042')
    await expect(page).toHaveTitle('Emerald Ape #042 · Kurio')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index, follow/)
    await page.goto('/')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index, follow/)
  })

  test('skip link leva o foco ao conteúdo principal', async ({ page, mock }) => {
    await mock.start('/')
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Ir para o conteúdo' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main')).toBeFocused()
  })

  test('navegação principal: atual marcado e páginas fora do escopo não são links', async ({
    page,
    mock,
    isMobile,
  }) => {
    test.skip(isMobile, 'a navegação principal é do desktop; o mobile usa a barra inferior')
    await mock.start('/')
    const nav = page.getByRole('navigation', { name: 'Principal' })
    await expect(nav.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page')
    await expect(nav.getByRole('link', { name: 'Mercado' })).toBeVisible()
    await expect(nav.getByRole('link', { name: /Criadores/ })).toHaveCount(0)
    await expect(nav.getByText('Criadores')).toBeVisible()
    await expect(nav.getByText('(em breve)')).toHaveCount(2)

    await nav.getByRole('link', { name: 'Mercado' }).click()
    await expect(page).toHaveURL(/#catalogo$/)
    // desktop: "Entrar" abre o modal (não navega)
    await page.getByRole('banner').getByRole('button', { name: 'Entrar' }).click()
    await expect(page.getByRole('dialog', { name: 'Entrar' })).toBeVisible()
  })

  test('barra inferior no mobile', async ({ page, mock, isMobile }) => {
    test.skip(!isMobile, 'a barra inferior só existe no mobile')
    await mock.start('/')
    const nav = page.getByRole('navigation', { name: 'Navegação móvel' })
    await expect(nav).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page')
    await nav.getByRole('link', { name: /Carrinho/ }).click()
    await expect(page).toHaveURL(/\/carrinho$/)
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeHidden()
  })

  test('selo do carrinho reflete a API e vai para o nome acessível', async ({
    page,
    mock,
    isMobile,
  }) => {
    await mock.post('/api/cart/items', {
      guestId: 'guest-layout-0001',
      body: { nftId: 'emerald-ape-042', editionId: 'ed-1-10', quantity: 2 },
    })
    // o app envia o X-Guest-Cart do localStorage: usa o mesmo id
    await page.evaluate(() => {
      localStorage.setItem('kurio:guest-cart', 'guest-layout-0001')
    })
    await mock.reload()
    await expectCartBadge(page, isMobile, 'Carrinho, 2 itens')
  })

  test('newsletter valida e é honesta sobre ser simulação', async ({ page, mock }) => {
    await mock.start('/')
    const footer = page.getByRole('contentinfo')
    const field = footer.getByLabel('Seu e-mail')
    await footer.getByRole('button', { name: 'Enviar' }).click()
    await expect(footer.getByRole('status')).toHaveText('Informe um e-mail válido.')
    await expect(field).toHaveAttribute('aria-invalid', 'true')

    await field.fill('pessoa@exemplo.com')
    await footer.getByRole('button', { name: 'Enviar' }).click()
    await expect(footer.getByRole('status')).toHaveText('Simulação: nenhum e-mail foi cadastrado.')
    await expect(field).toHaveValue('')
  })

  test('links externos abrem em nova aba com rel seguro e nome descritivo', async ({
    page,
    mock,
  }) => {
    await mock.start('/')
    const link = page.getByRole('link', { name: 'Kurio no Instagram (abre em nova aba)' })
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /noopener/)
  })

  for (const path of ['/', '/carrinho', '/entrar']) {
    test(`axe: sem violações graves em ${path}`, async ({ page, mock }) => {
      await mock.start(path)
      const results = await new AxeBuilder({ page }).analyze()
      const serious = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      )
      expect(
        serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`),
      ).toEqual([])
    })
  }
})
