import type { Page } from '@playwright/test'

import { expect, test } from '../fixtures/test'
import { expectSignedIn, loginForm, registerForm, signIn, signOut } from '../fixtures/helpers'

// §9.3: cadastro, login, expiração de sessão, logout e troca de usuário.
// Desktop: login e cadastro são um MODAL sobre a página. Mobile: são páginas (como nos frames).
const ANA = 'ana@kurio.test'
const BRUNO = 'bruno@kurio.test'

function firstCardHeart(page: Page) {
  return page
    .getByRole('region', { name: 'Catálogo de NFTs' })
    .getByRole('article')
    .first()
    .getByRole('button', { name: /^Favoritar/ })
}

async function fillRegister(
  page: Page,
  values: { user: string; email: string; password: string; confirm: string },
) {
  const form = registerForm(page)
  await form.getByLabel('Nome de usuário').fill(values.user)
  await form.getByLabel(/^E-mail/).fill(values.email)
  await form.getByLabel(/^Senha/).fill(values.password)
  await form.getByLabel('Confirmar senha').fill(values.confirm)
  await form.getByRole('button', { name: 'Criar conta', exact: true }).click()
}

test.describe('§9.3 login em modal (cobre a tela no mobile)', () => {
  test('abre sobre a página, alterna entre entrar e criar conta, e Esc devolve o foco', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/')
    // desktop: botão do header; mobile: "Conta" da barra inferior
    const trigger = isMobile
      ? page
          .getByRole('navigation', { name: 'Navegação móvel' })
          .getByRole('button', { name: 'Conta' })
      : page.getByRole('banner').getByRole('button', { name: 'Entrar' })
    await trigger.click()

    const dialog = page.getByRole('dialog', { name: 'Entrar' })
    await expect(dialog).toBeVisible()
    await expect(page).toHaveURL(/\/$/) // não navegou: o modal fica sobre a página
    await expect(dialog.getByRole('tab', { name: 'Entrar' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    // mobile: cobre a tela inteira; desktop: cartão centralizado
    const box = await dialog.boundingBox()
    const viewport = page.viewportSize()
    if (isMobile) expect(box?.width).toBe(viewport?.width)
    else expect(box?.width ?? 0).toBeLessThan((viewport?.width ?? 0) / 2)

    await dialog.getByRole('tab', { name: 'Criar conta' }).click()
    await expect(page.getByRole('dialog', { name: 'Criar perfil de colecionador' })).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })
})

test.describe('§9.3 conta e sessão', () => {
  test('cadastro cria a conta, já entra logado e volta para a home', async ({ page, isMobile }) => {
    await page.goto('/cadastro')
    await fillRegister(page, {
      user: 'carla',
      email: 'carla@kurio.test',
      password: 'Segredo123',
      confirm: 'Segredo123',
    })

    await expect(page).toHaveURL(/\/$/)
    await expectSignedIn(page, isMobile, 'carla')
  })

  test('validação: erros por campo, foco no primeiro e senhas que não conferem', async ({
    page,
  }) => {
    await page.goto('/cadastro')
    const form = registerForm(page)
    await form.getByRole('button', { name: 'Criar conta', exact: true }).click()
    const username = form.getByLabel('Nome de usuário')
    await expect(username).toHaveAttribute('aria-invalid', 'true')
    await expect(username).toBeFocused()
    await expect(form.getByLabel(/^E-mail/)).toHaveAttribute('aria-invalid', 'true')

    await fillRegister(page, {
      user: 'carla',
      email: 'carla@kurio.test',
      password: 'Segredo123',
      confirm: 'Outra123',
    })
    await expect(form.getByText('As senhas não conferem')).toBeVisible()
    await expect(form.getByLabel('Confirmar senha')).toHaveAccessibleDescription(/não conferem/)
  })

  test('conflito de cadastro: e-mail em uso aparece no campo', async ({ page }) => {
    await page.goto('/cadastro')
    await fillRegister(page, {
      user: 'novoana',
      email: ANA,
      password: 'Segredo123',
      confirm: 'Segredo123',
    })

    const email = registerForm(page).getByLabel(/^E-mail/)
    await expect(email).toHaveAttribute('aria-invalid', 'true')
    await expect(email).toHaveAccessibleDescription('Este e-mail já está em uso')
  })

  test('login inválido mostra o erro e não entra', async ({ page }) => {
    await signIn(page, ANA, 'errada123')
    await expect(loginForm(page).getByRole('alert')).toHaveText('E-mail ou senha incorretos.')
  })

  test('rota privada pede o login e, depois de entrar, volta para ela', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/pagamento')
    await expect(page.getByRole('dialog', { name: 'Entrar' })).toBeVisible()

    const form = loginForm(page)
    await form.getByLabel(/^E-mail/).fill(ANA)
    await form.getByLabel(/^Senha/).fill('Kurio#2026')
    await form.getByRole('button', { name: 'Entrar', exact: true }).click()

    await expect(page).toHaveURL(/\/pagamento$/)
    // o checkout é real: sem itens no carrinho, mostra o estado vazio (e não exige mais login)
    await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
    await expectSignedIn(page, isMobile)
  })

  test('redirecionamento só para caminho interno (sem open redirect)', async ({ page }) => {
    await page.goto('/entrar?redirect=https://evil.example/roubo')
    const form = loginForm(page)
    await form.getByLabel(/^E-mail/).fill(ANA)
    await form.getByLabel(/^Senha/).fill('Kurio#2026')
    await form.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page).toHaveURL(/\/$/)
    expect(new URL(page.url()).hostname).toBe('localhost')
  })

  test('sessão expira durante a navegação: avisa, pede o login e volta ao fluxo', async ({
    page,
    mock,
    isMobile,
  }) => {
    await signIn(page, ANA)
    await expectSignedIn(page, isMobile)
    await expect(firstCardHeart(page)).toBeVisible()

    await mock.call('POST', '/__mock/session/expire')
    await firstCardHeart(page).click() // qualquer chamada autenticada recebe 401

    await expect(page.getByRole('alert').filter({ hasText: 'Sua sessão expirou' })).toBeVisible()

    const form = loginForm(page)
    await form.getByLabel(/^E-mail/).fill(ANA)
    await form.getByLabel(/^Senha/).fill('Kurio#2026')
    await form.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page).toHaveURL(/\/$/) // voltou de onde parou
    await expectSignedIn(page, isMobile)
  })

  test('sessão expira pelo tempo (token de 2 h): o relógio avança e a próxima chamada pede o login', async ({
    page,
    isMobile,
  }) => {
    await page.clock.install() // o servidor simulado e o app passam a usar o mesmo relógio controlado
    await signIn(page, ANA)
    await expectSignedIn(page, isMobile)
    await expect(firstCardHeart(page)).toBeVisible()

    await page.clock.fastForward('02:01:00') // 2 h e 1 min depois: o token venceu
    await firstCardHeart(page).click()

    await expect(page.getByRole('alert').filter({ hasText: 'Sua sessão expirou' })).toBeVisible()
  })

  test('logout e troca de usuário não vazam dados privados', async ({ page, isMobile }) => {
    await signIn(page, ANA)
    await expectSignedIn(page, isMobile, 'Ana Souza')
    await firstCardHeart(page).click()
    await expect(firstCardHeart(page)).toHaveAttribute('aria-pressed', 'true')

    await signOut(page, isMobile)
    await expect(page).toHaveURL(/\/$/)
    if (!isMobile) {
      await expect(page.getByRole('banner').getByRole('button', { name: 'Entrar' })).toBeVisible()
    }
    await expect(page.getByText('Ana Souza')).toHaveCount(0)
    // visitante: o coração pede o login e não mostra favoritos de ninguém
    await expect(firstCardHeart(page)).not.toHaveAttribute('aria-pressed', /.+/)

    await signIn(page, BRUNO)
    await expectSignedIn(page, isMobile, 'Bruno Lima')
    await expect(firstCardHeart(page)).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByText('Ana Souza')).toHaveCount(0)
  })
})
