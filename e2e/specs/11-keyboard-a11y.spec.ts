import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

import { expect, test } from '../fixtures/test'
import { loginForm, openCheckout, signInAndWait, waitForSettled } from '../fixtures/helpers'

// §9.11 e §8: navegação por teclado, foco em diálogos, formulários com erros associados e a11y.
const MAX_TABS = 60

/** Foco dentro do elemento (para provar que o diálogo prende o foco). */
async function focusIsInside(page: Page, selector: string): Promise<boolean> {
  return page.evaluate(
    (css) => document.querySelector(css)?.contains(document.activeElement) ?? false,
    selector,
  )
}

/** Aperta Tab até o foco cair num elemento que casa; falha se não chegar lá. */
async function tabUntil(page: Page, matches: (page: Page) => Promise<boolean>): Promise<void> {
  for (let press = 0; press < MAX_TABS; press += 1) {
    await page.keyboard.press('Tab')
    if (await matches(page)) return
  }
  throw new Error('O foco não chegou ao elemento por teclado')
}

/** Nome acessível (ou texto) do elemento com foco. */
const focusedName = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement
    if (!element) return ''
    return element.getAttribute('aria-label') ?? element.textContent.trim()
  })

test.describe('§9.11 teclado e foco', () => {
  test('Tab chega a um card do catálogo, o foco é visível e Enter abre o NFT', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.getByRole('region', { name: 'Catálogo de NFTs' }).getByRole('article').first(),
    ).toBeVisible()

    await tabUntil(page, async (current) => (await focusedName(current)) === 'Emerald Ape #042')
    // foco visível: o card (que contém o link) desenha o contorno
    const outline = await page.evaluate(() => {
      const card = document.activeElement?.closest('article')
      return card ? getComputedStyle(card).outlineStyle : 'sem-card'
    })
    expect(outline).not.toBe('none')

    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/nft\/emerald-ape-042/)
  })

  test('foco visível nos controles do cabeçalho (desktop)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'o botão Entrar do cabeçalho é do desktop')
    await page.goto('/')
    const enter = page.getByRole('banner').getByRole('button', { name: 'Entrar' })
    await enter.focus()
    const width = await enter.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).outlineWidth),
    )
    expect(width).toBeGreaterThan(0)
  })

  test('edições (rádios): setas movem a seleção e a quantidade responde ao teclado', async ({
    page,
  }) => {
    await page.goto('/nft/emerald-ape-042')
    const first = page.getByRole('radio', { name: /^1\/1$/ })
    await first.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('radio', { name: /^1\/10$/ })).toBeChecked()

    const more = page.getByRole('button', { name: 'Aumentar quantidade' })
    await more.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await expect(page.getByRole('group', { name: 'Quantidade' }).getByRole('status')).toHaveText(
      '3',
    )
  })

  test('menu da conta abre por teclado, navega por setas e Esc devolve o foco', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'o menu da conta é do desktop')
    await signInAndWait(page, 'ana@kurio.test', false)
    const trigger = page.getByRole('button', { name: /^Conta de / })
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menuitem', { name: 'Meu perfil' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('menuitem', { name: 'Carteiras' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test('filtros no mobile: o drawer prende o foco e Esc o devolve ao botão', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'o drawer de filtros é do mobile')
    await page.goto('/')
    const trigger = page
      .getByRole('region', { name: 'Catálogo de NFTs' })
      .getByRole('button', { name: 'Filtros' })
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Filtros' })
    await expect(dialog).toBeVisible()

    for (let press = 0; press < 12; press += 1) {
      await page.keyboard.press('Tab')
      expect(await focusIsInside(page, '[role="dialog"]')).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test('modal de login prende o foco e Esc o fecha devolvendo o foco', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/')
    const trigger = isMobile
      ? page
          .getByRole('navigation', { name: 'Navegação móvel' })
          .getByRole('button', { name: 'Conta' })
      : page.getByRole('banner').getByRole('button', { name: 'Entrar' })
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog', { name: 'Entrar' })).toBeVisible()

    for (let press = 0; press < 14; press += 1) {
      await page.keyboard.press('Tab')
      expect(await focusIsInside(page, '[role="dialog"]')).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })
})

test.describe('§9.11 formulários: validação e erros associados', () => {
  test('login: erros por campo, ligados por aria-describedby, com foco no primeiro', async ({
    page,
  }) => {
    await page.goto('/entrar')
    const form = loginForm(page)
    await form.getByRole('button', { name: 'Entrar', exact: true }).click()

    const email = form.getByLabel(/^E-mail/)
    const password = form.getByLabel(/^Senha/)
    await expect(email).toHaveAttribute('aria-invalid', 'true')
    await expect(password).toHaveAttribute('aria-invalid', 'true')
    await expect(email).toBeFocused()
    await expect(email).toHaveAccessibleDescription(/e-mail/i)
    await expect(password).toHaveAccessibleDescription(/senha/i)

    // corrigir o campo remove o erro dele
    await email.fill('ana@kurio.test')
    await password.fill('x')
    await form.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(email).not.toHaveAttribute('aria-invalid', 'true')
  })

  test('mostrar/ocultar senha é um botão com estado (aria-pressed)', async ({ page }) => {
    await page.goto('/entrar')
    const form = loginForm(page)
    const toggle = form.getByRole('button', { name: 'Mostrar senha' })
    await form.getByLabel(/^Senha/).fill('segredo')
    await toggle.click()
    await expect(form.getByRole('button', { name: 'Ocultar senha' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(form.getByLabel(/^Senha/)).toHaveAttribute('type', 'text')
  })

  test('pagamento: dados do colecionador com erro associado e foco no primeiro inválido', async ({
    page,
    mock,
    isMobile,
  }) => {
    await openCheckout(page, mock, isMobile)
    const name = page.getByLabel(/^Nome de exibição/)
    await name.fill('')
    // conectar a carteira habilita o envio, que então valida o formulário
    await page.getByRole('button', { name: 'Conectar carteira' }).click()
    await expect(page.getByRole('button', { name: 'Desconectar carteira' })).toBeVisible()
    await page.getByRole('button', { name: 'Confirmar compra' }).click()
    await expect(name).toHaveAttribute('aria-invalid', 'true')
    await expect(name).toBeFocused()
    await expect(name).toHaveAccessibleDescription(/.+/)
  })
})

test.describe('§8 alternativas textuais e feedback acessível', () => {
  test('imagens do catálogo e do detalhe têm texto alternativo', async ({ page }) => {
    for (const path of ['/', '/nft/emerald-ape-042']) {
      await page.goto(path)
      await expect(page.getByRole('main').locator('img').first()).toBeVisible()
      const missing = await page.locator('main img:not([alt])').count()
      expect(missing, `img sem alt em ${path}`).toBe(0)
    }
    // a imagem principal do detalhe tem descrição; as miniaturas são decorativas (alt vazio)
    await expect(page.locator('main img[alt]:not([alt=""])').first()).toBeVisible()
  })

  test('mutation (favoritar) é anunciada em região aria-live', async ({ page, isMobile }) => {
    await signInAndWait(page, 'ana@kurio.test', isMobile)
    await page.goto('/')
    const card = page.getByRole('region', { name: 'Catálogo de NFTs' }).getByRole('article').first()
    await card.getByRole('button', { name: /^Favoritar/ }).click()
    const live = page.locator('[aria-live]:not(:empty), [role="status"]:not(:empty)')
    await expect(live.first()).toBeVisible()
  })
})

const ROUTES = ['/', '/nft/emerald-ape-042', '/carrinho'] as const
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag22aa']

type Violation = Awaited<ReturnType<AxeBuilder['analyze']>>['violations'][number]

/** Só o que o enunciado trata como grave (serious/critical), com o alvo para depurar. */
function seriousOf(violations: Violation[]): string[] {
  return violations
    .filter((item) => item.impact === 'serious' || item.impact === 'critical')
    .map((item) => `${item.id}: ${item.nodes.map((node) => node.target.join(' ')).join(' | ')}`)
}

test.describe('§8 acessibilidade (axe) e responsividade', () => {
  for (const path of ROUTES) {
    test(`axe sem violações graves em ${path}`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('main')).toBeVisible()
      await waitForSettled(page)
      const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()
      expect(seriousOf(results.violations)).toEqual([])
    })
  }

  test('axe: modal de login', async ({ page, isMobile }) => {
    await page.goto('/')
    const trigger = isMobile
      ? page
          .getByRole('navigation', { name: 'Navegação móvel' })
          .getByRole('button', { name: 'Conta' })
      : page.getByRole('banner').getByRole('button', { name: 'Entrar' })
    await trigger.click()
    await expect(page.getByRole('dialog', { name: 'Entrar' })).toBeVisible()
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()
    expect(seriousOf(results.violations)).toEqual([])
  })

  test('axe: telas autenticadas (perfil, carteiras e pagamento)', async ({
    page,
    mock,
    isMobile,
  }) => {
    await openCheckout(page, mock, isMobile)
    for (const path of ['/conta/perfil', '/conta/carteiras', '/pagamento']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await waitForSettled(page)
      const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()
      expect(seriousOf(results.violations), path).toEqual([])
    }
  })

  // O enunciado pede 390, 768 e 1440: sem overflow horizontal em nenhum.
  for (const width of [390, 768, 1440]) {
    test(`sem overflow horizontal em ${width.toString()} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const path of ['/', '/nft/emerald-ape-042', '/carrinho', '/entrar']) {
        await page.goto(path)
        // `#conteudo` (e não role=main): com o modal aberto o Radix tira o resto da árvore de a11y
        await expect(page.locator('#conteudo')).toBeAttached()
        await waitForSettled(page)
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        expect(overflow, `overflow em ${path} a ${width.toString()} px`).toBeLessThanOrEqual(0)
      }
    })
  }
})
