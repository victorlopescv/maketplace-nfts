import type { Page } from '@playwright/test'

import { OrderSchema, ProblemSchema, QuoteSchema, WalletListSchema } from '../../src/contracts'
import { expect, test } from '../fixtures/test'
import { confirmButton, connectWallet, currentToken, openCheckout } from '../fixtures/helpers'

// §9.7: falha de pagamento, clique repetido e timeout com recuperação do MESMO pedido.
function countOrderPosts(page: Page): () => number {
  let count = 0
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/orders') count += 1
  })
  return () => count
}

test.describe('§9.7 pagamento recusado', () => {
  test.use({ scenario: 'payment-rejected' })

  test('mostra a recusa, não mostra recibo e preserva os itens do carrinho', async ({
    page,
    mock,
    isMobile,
  }) => {
    test.setTimeout(60_000)
    await openCheckout(page, mock, isMobile)
    await connectWallet(page)
    await confirmButton(page).click()

    await expect(page.getByRole('alert')).toContainText('Pagamento recusado', { timeout: 15_000 })
    await expect(page.getByText('Seus NFTs agora estão na sua carteira')).toHaveCount(0)
    await expect(page.getByText(/Seus itens continuam no carrinho/)).toBeVisible()

    await page.getByRole('link', { name: 'Voltar ao carrinho' }).click()
    await expect(page.getByText('Emerald Ape #042').first()).toBeVisible()
    const scope = isMobile
      ? page.getByRole('navigation', { name: 'Navegação móvel' })
      : page.getByRole('banner')
    await expect(scope.getByRole('link', { name: 'Carrinho, 2 itens' })).toBeVisible()
  })
})

test.describe('§9.7 clique repetido', () => {
  test('dois cliques em "Confirmar compra" criam UM pedido', async ({ page, mock, isMobile }) => {
    test.setTimeout(60_000)
    const posts = countOrderPosts(page)
    await openCheckout(page, mock, isMobile)
    await connectWallet(page)

    await confirmButton(page).dblclick()
    await expect(page).toHaveURL(/\/pedido\/ord-/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Seus NFTs agora estão na sua carteira',
      {
        timeout: 15_000,
      },
    )
    expect(posts()).toBe(1)
  })

  test('idempotência na API: mesma chave + mesmo corpo = mesmo pedido; corpo diferente = 409', async ({
    page,
    mock,
    isMobile,
  }) => {
    await openCheckout(page, mock, isMobile)
    const token = await currentToken(page)
    const wallets = await mock.get('/api/me/wallets', { token })
    const walletId = WalletListSchema.parse(wallets.body).items[0]?.id ?? ''
    await mock.post(`/api/me/wallets/${walletId}/connect`, { token })
    const quote = await mock.post('/api/quotes', { token, body: { network: 'ethereum' } })
    const quoteId = QuoteSchema.parse(quote.body).quoteId
    const buyer = {
      displayName: 'Ana Souza',
      username: 'ana',
      email: 'ana@kurio.test',
      profileName: 'Ana',
    }
    const body = { quoteId, walletId, network: 'ethereum', buyer }

    const idempotencyKey = 'idem-0001-abcdef'
    const first = await mock.call('POST', '/api/orders', {
      token,
      body,
      headers: { 'Idempotency-Key': idempotencyKey },
    })
    const again = await mock.call('POST', '/api/orders', {
      token,
      body,
      headers: { 'Idempotency-Key': idempotencyKey },
    })
    expect(first.status).toBe(201)
    expect(again.status).toBe(200)
    expect(OrderSchema.parse(again.body).id).toBe(OrderSchema.parse(first.body).id)

    const other = await mock.call('POST', '/api/orders', {
      token,
      body: { ...body, buyer: { ...buyer, displayName: 'Outro Nome' } },
      headers: { 'Idempotency-Key': idempotencyKey },
    })
    expect(other.status).toBe(409)
    expect(ProblemSchema.parse(other.body).code).toBe('IDEMPOTENCY_MISMATCH')

    const noKey = await mock.call('POST', '/api/orders', { token, body })
    expect(noKey.status).toBe(422)
  })
})

test.describe('§9.7 timeout após criar o pedido', () => {
  test.use({ scenario: 'order-timeout-then-recover' })

  test('a resposta se perde, o cliente reenvia com a mesma chave e recupera o MESMO pedido', async ({
    page,
    mock,
    isMobile,
  }) => {
    const posts = countOrderPosts(page)
    // Relógio controlado: o tempo segue normal, mas os timers (timeout do Axios, espera do servidor
    // simulado e backoff) avançam sob comando, sem esperar os ~25 s reais.
    await page.clock.install()
    await openCheckout(page, mock, isMobile)
    await connectWallet(page)
    await confirmButton(page).click()
    await expect(confirmButton(page)).toBeDisabled() // enquanto espera, não dá para clicar de novo

    // 1º envio: o servidor cria e demora 15 s; o cliente desiste em 10 s e reenvia com a mesma chave
    await expect(async () => {
      await page.clock.fastForward('00:05')
      await expect(page).toHaveURL(/\/pedido\/ord-/, { timeout: 500 })
    }).toPass()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Seus NFTs agora estão na sua carteira',
    )
    expect(posts()).toBe(2) // um envio perdido + o reenvio

    // um pedido só: o estoque baixou 2 (de 10 para 8), não 4
    await page.goto('/nft/emerald-ape-042')
    await page
      .locator('label')
      .filter({ has: page.getByRole('radio', { name: /^1\/10$/ }) })
      .click()
    await expect(page.getByText(/Disponíveis: 8 /)).toBeVisible()
  })
})

test.describe('§9.7 recuperação após refresh', () => {
  test('recarregar a página do pedido pendente não cria outro pedido', async ({
    page,
    mock,
    isMobile,
  }) => {
    test.setTimeout(60_000)
    const posts = countOrderPosts(page)
    await openCheckout(page, mock, isMobile)
    await connectWallet(page)
    await confirmButton(page).click()
    await expect(page).toHaveURL(/\/pedido\/ord-/)

    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      /Aguardando confirmação|Seus NFTs agora estão na sua carteira/,
    )
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Seus NFTs agora estão na sua carteira',
      {
        timeout: 15_000,
      },
    )
    expect(posts()).toBe(1) // só o envio original: o reload não criou outro pedido
  })
})

test.describe('§9.7 carteira: conexão, desconexão e recusa', () => {
  test('conecta e desconecta; a compra só habilita com a carteira conectada', async ({
    page,
    mock,
    isMobile,
  }) => {
    await openCheckout(page, mock, isMobile)
    await expect(confirmButton(page)).toBeDisabled()
    await connectWallet(page)
    await expect(page.getByText('Conectada', { exact: true })).toBeVisible()
    await expect(confirmButton(page)).toBeEnabled()

    await page.getByRole('button', { name: 'Desconectar carteira' }).click()
    await expect(page.getByRole('button', { name: 'Conectar carteira' })).toBeVisible()
    await expect(confirmButton(page)).toBeDisabled()
  })

  test('rede diferente da carteira bloqueia a compra e explica', async ({
    page,
    mock,
    isMobile,
  }) => {
    await openCheckout(page, mock, isMobile)
    await connectWallet(page)
    await page.getByLabel('Rede').selectOption({ label: 'Polygon' })
    await expect(page.getByText(/A carteira selecionada está na rede Ethereum/)).toBeVisible()
    await expect(confirmButton(page)).toBeDisabled()
  })
})

test.describe('§9.7 recusa da carteira (cenário)', () => {
  test.use({ scenario: 'wallet-rejected' })

  test('a conexão é recusada: mostra o erro e a compra continua bloqueada', async ({
    page,
    mock,
    isMobile,
  }) => {
    await openCheckout(page, mock, isMobile)
    await page.getByRole('button', { name: 'Conectar carteira' }).click()
    await expect(page.getByRole('alert')).toHaveText(
      'A conexão foi recusada na carteira. Tente de novo.',
    )
    await expect(confirmButton(page)).toBeDisabled()
  })
})

test.describe('§9.7 sessão expira durante o checkout', () => {
  test('pede o login de novo e volta ao pagamento com o formulário preservado', async ({
    page,
    mock,
    isMobile,
  }) => {
    await openCheckout(page, mock, isMobile)
    await page.getByLabel('Observação do colecionador (opcional)').fill('Entrega rápida, por favor')

    await mock.call('POST', '/__mock/session/expire')
    await page.getByRole('button', { name: 'Conectar carteira' }).click() // chamada autenticada → 401

    await expect(page.getByRole('alert').filter({ hasText: 'Sua sessão expirou' })).toBeVisible()
    const form = page.locator('form').filter({ has: page.getByLabel(/^Senha/) })
    await form.getByLabel(/^E-mail/).fill('ana@kurio.test')
    await form.getByLabel(/^Senha/).fill('Kurio#2026')
    await form.getByRole('button', { name: 'Entrar', exact: true }).click()

    await expect(page).toHaveURL(/\/pagamento$/)
    await expect(page.getByLabel('Observação do colecionador (opcional)')).toHaveValue(
      'Entrega rápida, por favor',
    )
    await expect(page.getByLabel(/^Nome de exibição/)).toHaveValue('Ana Souza')
  })
})
