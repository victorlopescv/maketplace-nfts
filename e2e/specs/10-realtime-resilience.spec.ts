import { expect, test } from '../fixtures/test'
import {
  confirmButton,
  connectWallet,
  expectSignedIn,
  openCheckout,
  signIn,
  signOut,
  waitForSocket,
} from '../fixtures/helpers'

// §9.10: eventos duplicados ou antigos, desconexão e retomada de pedido pendente, e isolamento entre sessões.
function orderIdFrom(url: string): string {
  return new URL(url).pathname.split('/').pop() ?? ''
}

test.describe('§9.10 eventos duplicados e antigos', () => {
  test('evento duplicado é ignorado e evento antigo não regride o estado', async ({
    page,
    mock,
  }) => {
    await page.goto('/nft/emerald-ape-042')
    await expect(page.getByText('1.19 ETH').first()).toBeVisible()
    await waitForSocket(mock)

    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', { body: { price: '1.25' } })
    await expect(page.getByText('1.25 ETH').first()).toBeVisible()
    const toast = page.getByText('Preço de Emerald Ape #042 mudou para 1.25 ETH.')
    await expect(toast).toHaveCount(1)

    // duplicata (mesmo eventId): nenhum efeito reaplicado, nenhum aviso repetido
    const duplicated = await mock.post('/__mock/realtime/duplicate-last')
    expect(duplicated.status).toBe(200)
    // evento-sentinela: chega depois da duplicata pelo mesmo socket, então ela já foi processada
    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', { body: { price: '1.27' } })
    await expect(page.getByText('1.27 ETH').first()).toBeVisible()
    await expect(toast).toHaveCount(1)

    // evento antigo (versão menor, preço 0.01): o estado mais novo permanece
    const stale = await mock.post('/__mock/realtime/emit-stale')
    expect(stale.status).toBe(200)
    // novo sentinela: com ele visível, o evento antigo (anterior ao sentinela) já foi descartado
    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', { body: { price: '1.29' } })
    await expect(page.getByText('1.29 ETH').first()).toBeVisible()
    await expect(page.getByText('0.01 ETH')).toHaveCount(0)
  })
})

test.describe('§9.10 queda de conexão com pedido pendente', () => {
  test('desconecta, reconecta e retoma o pedido sem criar outra compra', async ({
    page,
    mock,
    isMobile,
  }) => {
    test.setTimeout(60_000)
    let posts = 0
    page.on('request', (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/orders')
        posts += 1
    })
    await openCheckout(page, mock, isMobile)
    await connectWallet(page)
    await confirmButton(page).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aguardando confirmação')
    await waitForSocket(mock, { signedIn: true })

    // a conexão cai; o pedido é resolvido pelo servidor enquanto o cliente está fora (evento perdido)
    const dropped = await mock.post('/__mock/realtime/drop')
    expect(dropped.status).toBe(200)
    await mock.post(`/__mock/orders/${orderIdFrom(page.url())}/resolve`)

    // o socket reconecta sozinho e reconcilia com a REST: o recibo aparece
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Seus NFTs agora estão na sua carteira',
      {
        timeout: 20_000,
      },
    )
    expect(posts).toBe(1)
  })
})

test.describe('§9.10 troca de usuário', () => {
  test('evento de pedido da sessão anterior não atinge o outro usuário', async ({
    page,
    mock,
    isMobile,
  }) => {
    test.setTimeout(60_000)
    await openCheckout(page, mock, isMobile)
    await connectWallet(page)
    await confirmButton(page).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aguardando confirmação')
    const anaOrder = orderIdFrom(page.url())

    await signOut(page, isMobile)
    await expect(page).toHaveURL(/\/$/)
    await signIn(page, 'bruno@kurio.test')
    await expectSignedIn(page, isMobile, 'Bruno Lima')
    await waitForSocket(mock, { signedIn: true })

    // navegação no próprio app (sem recarregar): o detalhe monta consultas novas, ligadas ao cache atual
    await page
      .getByRole('region', { name: 'Catálogo de NFTs' })
      .getByRole('article')
      .first()
      .getByRole('link', { name: 'Emerald Ape #042' })
      .click()
    await expect(page).toHaveURL(/\/nft\/emerald-ape-042$/)
    await expect(page.getByText('1.19 ETH').first()).toBeVisible()

    // o pedido da Ana é resolvido agora: Bruno não pode ver aviso, redirecionamento nem recibo
    await mock.post(`/__mock/orders/${anaOrder}/resolve`)
    // evento público depois do privado: quando ele chega, o evento da Ana já teria chegado também
    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', { body: { price: '1.31' } })
    await expect(page.getByText('1.31 ETH').first()).toBeVisible()
    await expect(page).toHaveURL(/\/nft\/emerald-ape-042$/)
    await expect(page.getByText('Seus NFTs agora estão na sua carteira')).toHaveCount(0)

    // e Bruno não abre o pedido da Ana pela API (404)
    await page.goto(`/pedido/${anaOrder}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pedido não encontrado')

    // eventos públicos continuam chegando ao socket novo de Bruno
    await page.goto('/nft/emerald-ape-042')
    await expect(page.getByText('1.31 ETH').first()).toBeVisible()
    await waitForSocket(mock, { signedIn: true })
    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', { body: { price: '1.30' } })
    await expect(page.getByText('1.30 ETH').first()).toBeVisible()
  })
})

test.describe('§9.10 tempo real depois de entrar e de sair', () => {
  test('entrar e sair sem recarregar: o catálogo na tela continua recebendo eventos', async ({
    page,
    mock,
    isMobile,
  }) => {
    await signIn(page, 'bruno@kurio.test')
    await expectSignedIn(page, isMobile, 'Bruno Lima')
    await expect(page.getByText('1.19 ETH').first()).toBeVisible()
    await waitForSocket(mock, { signedIn: true })

    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', { body: { price: '1.31' } })
    await expect(page.getByText('1.31 ETH').first()).toBeVisible()

    await signOut(page, isMobile)
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByText('1.31 ETH').first()).toBeVisible()
    await waitForSocket(mock)

    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', { body: { price: '1.33' } })
    await expect(page.getByText('1.33 ETH').first()).toBeVisible()
  })
})
