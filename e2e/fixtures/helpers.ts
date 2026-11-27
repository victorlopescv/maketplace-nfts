import type { Locator, Page } from '@playwright/test'
import { crc32, deflateSync } from 'node:zlib'
import { z } from 'zod'

import { expect, PASSWORD, type MockApi } from './test'

export const GUEST_ID = 'guest-e2e-0001'

/** Formulário de login: no desktop está no modal; no mobile, na página `/entrar`. */
export function loginForm(page: Page): Locator {
  return page
    .locator('form')
    .filter({ has: page.getByLabel(/^Senha/) })
    .filter({ hasNot: page.getByLabel('Confirmar senha') })
}

/** Formulário de cadastro (modal no desktop, página `/cadastro` no mobile). */
export function registerForm(page: Page): Locator {
  return page.locator('form').filter({ has: page.getByLabel('Confirmar senha') })
}

/** Entra pela interface (`/entrar`), como o usuário faria. */
export async function signIn(page: Page, email: string, password = PASSWORD): Promise<void> {
  await page.goto('/entrar')
  const form = loginForm(page)
  await form.getByLabel(/^E-mail/).fill(email)
  await form.getByLabel(/^Senha/).fill(password)
  await form.getByRole('button', { name: 'Entrar', exact: true }).click()
}

/** Entra e espera a sessão ficar pronta (a navegação de volta e o menu da conta). */
export async function signInAndWait(
  page: Page,
  email: string,
  isMobile: boolean,
  password = PASSWORD,
): Promise<void> {
  await signIn(page, email, password)
  await page.waitForURL((url) => !url.pathname.startsWith('/entrar'))
  await expectSignedIn(page, isMobile)
}

/** Mobile: o header some e a barra inferior só existe na home; o caminho de volta é o botão "Voltar". */
export async function goHome(page: Page, isMobile: boolean): Promise<void> {
  if (!isMobile) {
    await page.getByRole('link', { name: 'Kurio, página inicial' }).click()
    return
  }
  for (let step = 0; step < 8; step += 1) {
    const before = page.url()
    if (new URL(before).pathname === '/') return
    await page.getByRole('button', { name: 'Voltar' }).click()
    await expect.poll(() => page.url()).not.toBe(before)
  }
}

/** Selo do carrinho: no header (desktop) ou na barra inferior da home (mobile; fora da home não há selo). */
export async function expectCartBadge(page: Page, isMobile: boolean, name: string): Promise<void> {
  if (isMobile && new URL(page.url()).pathname !== '/') return
  const scope = isMobile
    ? page.getByRole('navigation', { name: 'Navegação móvel' })
    : page.getByRole('banner')
  await expect(scope.getByRole('link', { name })).toBeVisible()
}

/** Logado: desktop mostra o menu da conta; mobile mostra "Minha conta" na barra inferior (só na home). */
export async function expectSignedIn(page: Page, isMobile: boolean, name?: string): Promise<void> {
  if (isMobile) {
    if (new URL(page.url()).pathname !== '/') return // fora da home não há UI de conta no mobile
    await expect(
      page
        .getByRole('navigation', { name: 'Navegação móvel' })
        .getByRole('link', { name: 'Minha conta' }),
    ).toBeVisible({ timeout: 20_000 })
  } else {
    await expect(
      page.getByRole('button', { name: name ? `Conta de ${name}` : /^Conta de / }),
    ).toBeVisible({ timeout: 20_000 })
  }
}

/** Sair: desktop pelo menu da conta; mobile pela página da conta ("Sair" no menu da conta). */
export async function signOut(page: Page, isMobile: boolean): Promise<void> {
  if (isMobile) {
    await goHome(page, true)
    await page
      .getByRole('navigation', { name: 'Navegação móvel' })
      .getByRole('link', { name: 'Minha conta' })
      .click()
    await page
      .getByRole('navigation', { name: 'Minha conta' })
      .getByRole('button', { name: 'Sair' })
      .click()
  } else {
    await page.getByRole('button', { name: /^Conta de / }).click()
    await page.getByRole('menuitem', { name: 'Sair' }).click()
  }
}

/** Visitante com itens no carrinho: o app e o teste usam o mesmo `X-Guest-Cart`. */
export async function seedGuestCart(
  page: Page,
  mock: MockApi,
  items: { nftId: string; editionId: string; quantity: number }[],
): Promise<void> {
  await mock.start('/entrar')
  await page.evaluate((id) => {
    localStorage.setItem('kurio:guest-cart', id)
  }, GUEST_ID)
  for (const body of items) {
    const response = await mock.post('/api/cart/items', { guestId: GUEST_ID, body })
    expect(response.status).toBe(201)
  }
}

export const EMERALD = { nftId: 'emerald-ape-042', editionId: 'ed-1-10' }

/** Token da sessão atual (para montar o carrinho do usuário pela API do mock). */
export async function currentToken(page: Page): Promise<string> {
  const raw = await page.evaluate(() => localStorage.getItem('kurio:session'))
  expect(raw).toBeTruthy()
  const session: unknown = JSON.parse(raw ?? '{}')
  return z.object({ token: z.string() }).parse(session).token
}

/**
 * Prepara o checkout: entra como Ana, põe itens no carrinho DELA (API) e abre `/pagamento`.
 * Não conecta a carteira nem confirma: cada teste decide.
 */
export async function openCheckout(
  page: Page,
  mock: MockApi,
  isMobile: boolean,
  items = [{ ...EMERALD, quantity: 2 }],
): Promise<void> {
  await signIn(page, 'ana@kurio.test')
  await page.waitForURL((url) => !url.pathname.startsWith('/entrar'))
  await expectSignedIn(page, isMobile)
  const token = await currentToken(page)
  for (const body of items) {
    const response = await mock.post('/api/cart/items', { token, body })
    expect(response.status).toBe(201)
  }
  await page.goto('/pagamento')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pagamento com carteira')
}

export async function connectWallet(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await expect(page.getByRole('button', { name: 'Desconectar carteira' })).toBeVisible()
}

export function confirmButton(page: Page): Locator {
  return page.getByRole('button', { name: /^(Confirmar compra|Enviando pedido)/ })
}

function pngChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, checksum])
}

/** PNG sólido e VÁLIDO (decodifica no navegador), gerado na hora: sem arquivo binário no repositório. */
export function solidPng(size = 8, rgb: [number, number, number] = [210, 138, 76]): Buffer {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8 // 8 bits por canal
  header[9] = 2 // RGB
  const row = Buffer.concat([
    Buffer.from([0]),
    Buffer.from(Array.from({ length: size }, () => rgb).flat()),
  ])
  const raw = Buffer.concat(Array.from({ length: size }, () => row))
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

const RealtimeStateSchema = z.object({
  realtime: z.object({ total: z.number(), userIds: z.array(z.string().nullable()) }),
})

/**
 * Espera o socket do app conectar (e, com `signedIn`, autenticar). O app não expõe esse estado:
 * a fonte é o servidor simulado, que conta as conexões em `GET /__mock/state`.
 */
export async function waitForSocket(mock: MockApi, { signedIn = false } = {}): Promise<void> {
  await expect
    .poll(async () => {
      const { realtime } = RealtimeStateSchema.parse((await mock.get('/__mock/state')).body)
      return realtime.total > 0 && (!signedIn || realtime.userIds.every((id) => id !== null))
    })
    .toBe(true)
}

/** Espera a tela assentar: fontes, imagens carregadas e nenhum skeleton (sem dormir). */
export async function waitForSettled(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready)
  await expect
    .poll(() =>
      page
        .locator('img')
        .evaluateAll((nodes) =>
          nodes.every(
            (node) => node instanceof HTMLImageElement && node.complete && node.naturalWidth > 0,
          ),
        ),
    )
    .toBe(true)
  await expect(page.locator('.skeleton')).toHaveCount(0)
}
