import { z } from 'zod'

import {
  CartSchema,
  FavoritesSchema,
  NftPageSchema,
  NftSchema,
  ProblemSchema,
  QuoteSchema,
  SessionSchema,
  WalletListSchema,
} from '../../src/contracts'
import { expect, test } from '../fixtures/test'

// Contratos do mock (enunciado §5/§6): cada resposta é validada contra o schema zod do app.
const GUEST = 'guest-0000-aaaa'

test.describe('mock REST: catálogo', () => {
  test('lista com paginação, facets e faixa de preço', async ({ mock }) => {
    const response = await mock.get('/api/nfts?page=1&pageSize=12')
    expect(response.status).toBe(200)
    const page = NftPageSchema.parse(response.body)
    expect(page.items).toHaveLength(12)
    expect(page.total).toBe(36)
    expect(page.totalPages).toBe(3)
    expect(page.priceRange).toEqual({ min: '0.39', max: '12.38' })
    expect(page.facets.collections).toHaveLength(8)
    expect(page.facets.networks.reduce((sum, facet) => sum + facet.count, 0)).toBe(36)
  })

  test('filtros combinam, ordenam e o total acompanha', async ({ mock }) => {
    const response = await mock.get(
      '/api/nfts?collection[]=arte-digital&collection[]=fotografia&network[]=ethereum&sort=price_asc',
    )
    const page = NftPageSchema.parse(response.body)
    expect(page.total).toBeGreaterThan(0)
    for (const nft of page.items) {
      expect(['arte-digital', 'fotografia']).toContain(nft.collection.id)
      expect(nft.network).toBe('ethereum')
    }
    const prices = page.items.map((nft) => Number(nft.price))
    expect(prices).toEqual([...prices].sort((a, b) => a - b))
  })

  test('busca por nome e faixa de preço', async ({ mock }) => {
    const search = NftPageSchema.parse((await mock.get('/api/nfts?q=emerald')).body)
    expect(search.items.map((nft) => nft.id)).toContain('emerald-ape-042')
    const range = NftPageSchema.parse((await mock.get('/api/nfts?priceMin=1&priceMax=1.3')).body)
    for (const nft of range.items) {
      expect(Number(nft.price)).toBeGreaterThanOrEqual(1)
      expect(Number(nft.price)).toBeLessThanOrEqual(1.3)
    }
  })

  test('abas "novos lançamentos" e "em alta" restringem o conjunto', async ({ mock }) => {
    const fresh = NftPageSchema.parse((await mock.get('/api/nfts?view=new&pageSize=48')).body)
    expect(fresh.total).toBe(8)
    const trending = NftPageSchema.parse(
      (await mock.get('/api/nfts?view=trending&sort=popular&pageSize=48')).body,
    )
    expect(trending.total).toBe(12)
    const counts = trending.items.map((nft) => nft.rating.count)
    expect(counts).toEqual([...counts].sort((a, b) => b - a))
    // a faixa de preço (limites do slider) é do catálogo inteiro, não da aba
    expect(fresh.priceRange).toEqual({ min: '0.39', max: '12.38' })
  })

  test('resultado vazio e página fora do intervalo não quebram', async ({ mock }) => {
    const empty = NftPageSchema.parse((await mock.get('/api/nfts?q=zzzz-inexistente')).body)
    expect(empty).toMatchObject({ items: [], total: 0, totalPages: 0 })
    const beyond = NftPageSchema.parse((await mock.get('/api/nfts?page=99')).body)
    expect(beyond.items).toEqual([])
    expect(beyond.total).toBe(36)
  })

  test('detalhe, NFT inexistente (404) e parâmetro inválido (422)', async ({ mock }) => {
    const detail = await mock.get('/api/nfts/emerald-ape-042')
    expect(NftSchema.parse(detail.body)).toMatchObject({ id: 'emerald-ape-042', price: '1.19' })

    const missing = await mock.get('/api/nfts/nao-existe')
    expect(missing.status).toBe(404)
    expect(missing.contentType).toContain('application/problem+json')
    expect(ProblemSchema.parse(missing.body).code).toBe('NFT_NOT_FOUND')

    const invalid = await mock.get('/api/nfts?page=0&sort=foo')
    expect(invalid.status).toBe(422)
    expect(ProblemSchema.parse(invalid.body).code).toBe('VALIDATION_ERROR')
  })
})

test.describe('mock REST: sessão e isolamento', () => {
  test('cadastro, conflito, login inválido e sessão', async ({ mock }) => {
    const created = await mock.post('/api/auth/register', {
      body: { username: 'carla', email: 'carla@kurio.test', password: 'Segredo123' },
    })
    expect(created.status).toBe(201)
    const session = SessionSchema.parse(created.body)
    expect(JSON.stringify(created.body)).not.toMatch(/password|hash|salt/i)

    const conflict = await mock.post('/api/auth/register', {
      body: { username: 'outra', email: 'ana@kurio.test', password: 'Segredo123' },
    })
    expect(conflict.status).toBe(409)
    const problem = ProblemSchema.parse(conflict.body)
    expect(problem.code).toBe('EMAIL_TAKEN')
    expect(problem.errors?.[0]?.field).toBe('email')

    const wrong = await mock.post('/api/auth/login', {
      body: { email: 'ana@kurio.test', password: 'errada123' },
    })
    expect(wrong.status).toBe(401)
    expect(ProblemSchema.parse(wrong.body).code).toBe('INVALID_CREDENTIALS')

    const ok = await mock.get('/api/auth/session', { token: session.token })
    expect(ok.status).toBe(200)
    expect((await mock.get('/api/auth/session')).status).toBe(401)
  })

  test('validação com .strict(): campo extra e senha fraca viram 422 por campo', async ({
    mock,
  }) => {
    const response = await mock.post('/api/auth/register', {
      body: { username: 'x', email: 'invalido', password: '123', admin: true },
    })
    expect(response.status).toBe(422)
    const fields = (ProblemSchema.parse(response.body).errors ?? []).map((error) => error.field)
    expect(fields).toEqual(expect.arrayContaining(['username', 'email', 'password', 'admin']))
  })

  test('expiração e logout invalidam o token', async ({ mock }) => {
    const token = await mock.login('ana@kurio.test')
    expect((await mock.get('/api/me/profile', { token })).status).toBe(200)

    await mock.post('/__mock/session/expire')
    const expired = await mock.get('/api/me/profile', { token })
    expect(expired.status).toBe(401)
    expect(ProblemSchema.parse(expired.body).code).toBe('SESSION_EXPIRED')

    const fresh = await mock.login('bruno@kurio.test')
    expect((await mock.post('/api/auth/logout', { token: fresh })).status).toBe(204)
    expect((await mock.get('/api/me/profile', { token: fresh })).status).toBe(401)
  })

  test('favoritos e carteiras são isolados por usuário (sem vazamento)', async ({ mock }) => {
    const ana = await mock.login('ana@kurio.test')
    const bruno = await mock.login('bruno@kurio.test')

    await mock.put('/api/me/favorites/emerald-ape-042', { token: ana })
    await mock.put('/api/me/favorites/emerald-ape-042', { token: ana }) // idempotente
    expect(
      FavoritesSchema.parse((await mock.get('/api/me/favorites', { token: ana })).body).nftIds,
    ).toEqual(['emerald-ape-042'])
    expect(
      FavoritesSchema.parse((await mock.get('/api/me/favorites', { token: bruno })).body).nftIds,
    ).toEqual([])

    const anaWallets = WalletListSchema.parse(
      (await mock.get('/api/me/wallets', { token: ana })).body,
    )
    const brunoWallets = WalletListSchema.parse(
      (await mock.get('/api/me/wallets', { token: bruno })).body,
    )
    expect(anaWallets.items).toHaveLength(2)
    expect(brunoWallets.items).toHaveLength(1)

    // ownership: carteira de outro usuário responde 404
    const foreign = anaWallets.items[0]?.id ?? ''
    expect((await mock.post(`/api/me/wallets/${foreign}/connect`, { token: bruno })).status).toBe(
      404,
    )
    expect((await mock.get('/api/me/favorites')).status).toBe(401)
  })
})

test.describe('mock REST: carrinho, cupom e cotação', () => {
  const ITEM = { nftId: 'emerald-ape-042', editionId: 'ed-1-10', quantity: 2 }

  test('carrinho do visitante, limites e disponibilidade', async ({ mock }) => {
    const added = await mock.post('/api/cart/items', { guestId: GUEST, body: ITEM })
    expect(added.status).toBe(201)
    const cart = CartSchema.parse(added.body)
    expect(cart.items).toHaveLength(1)
    expect(cart.items[0]).toMatchObject({ quantity: 2, unitPrice: '1.19', editionLabel: '1/10' })

    // mesma linha soma a quantidade
    const again = CartSchema.parse(
      (await mock.post('/api/cart/items', { guestId: GUEST, body: ITEM })).body,
    )
    expect(again.items[0]?.quantity).toBe(4)

    // acima do disponível: 409 com `available`
    const tooMany = await mock.patch(`/api/cart/items/${again.items[0]?.id ?? ''}`, {
      guestId: GUEST,
      body: { quantity: 10 },
    })
    const sold = await mock.post('/api/cart/items', {
      guestId: GUEST,
      body: { nftId: 'emerald-ape-042', editionId: 'ed-1-1', quantity: 2 },
    })
    expect([tooMany.status, sold.status]).toContain(409)
    expect(ProblemSchema.parse(sold.body)).toMatchObject({ code: 'OUT_OF_STOCK', available: 1 })

    // sem visitante nem login: 401
    expect((await mock.get('/api/cart')).status).toBe(401)
  })

  test('cupom válido, expirado e inválido; cotação com valores exatos', async ({ mock }) => {
    await mock.post('/api/cart/items', { guestId: GUEST, body: ITEM })

    const expired = await mock.put('/api/cart/coupon', {
      guestId: GUEST,
      body: { code: 'EXPIRADO' },
    })
    expect(expired.status).toBe(422)
    expect(ProblemSchema.parse(expired.body).code).toBe('COUPON_EXPIRED')
    const invalid = await mock.put('/api/cart/coupon', {
      guestId: GUEST,
      body: { code: 'NAOEXISTE' },
    })
    expect(ProblemSchema.parse(invalid.body).code).toBe('COUPON_INVALID')

    const applied = CartSchema.parse(
      (await mock.put('/api/cart/coupon', { guestId: GUEST, body: { code: 'kurio10' } })).body,
    )
    expect(applied.coupon).toEqual({ code: 'KURIO10', percent: 10 })

    const quote = QuoteSchema.parse(
      (await mock.post('/api/quotes', { guestId: GUEST, body: { network: 'ethereum' } })).body,
    )
    // 2 × 1.19 = 2.38 · desconto 10% = 0.238 · taxa 0.016 · total 2.158 (BigInt wei, sem erro de float)
    expect(quote).toMatchObject({
      subtotal: '2.38',
      discount: '0.238',
      networkFee: '0.016',
      total: '2.158',
      issues: [],
    })

    const removed = CartSchema.parse(
      (await mock.delete('/api/cart/coupon', { guestId: GUEST })).body,
    )
    expect(removed.coupon).toBeNull()
  })

  test('carrinho vazio não gera cotação (422)', async ({ mock }) => {
    const response = await mock.post('/api/quotes', { guestId: GUEST, body: {} })
    expect(response.status).toBe(422)
  })

  test('preço mudou: a cotação avisa o item e o carrinho reflete o preço atual', async ({
    mock,
  }) => {
    await mock.post('/api/cart/items', { guestId: GUEST, body: ITEM })
    const patched = await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', {
      body: { price: '1.25' },
    })
    expect(NftSchema.parse(patched.body).version).toBe(2)

    const quote = QuoteSchema.parse(
      (await mock.post('/api/quotes', { guestId: GUEST, body: { network: 'polygon' } })).body,
    )
    expect(quote.issues).toHaveLength(1)
    expect(quote.issues[0]).toMatchObject({
      type: 'PRICE_CHANGED',
      previousPrice: '1.19',
      currentPrice: '1.25',
    })
    expect(quote).toMatchObject({ subtotal: '2.5', networkFee: '0.002', total: '2.502' })
  })

  test('carrinho do visitante é mesclado ao do usuário no login e sobrevive ao refresh', async ({
    mock,
  }) => {
    await mock.post('/api/cart/items', { guestId: GUEST, body: ITEM })
    await mock.reload()
    const afterReload = CartSchema.parse((await mock.get('/api/cart', { guestId: GUEST })).body)
    expect(afterReload.items).toHaveLength(1)

    const token = await mock.login('ana@kurio.test')
    const merged = CartSchema.parse(
      (await mock.post('/api/cart/merge', { token, body: { guestCartId: GUEST } })).body,
    )
    expect(merged.items[0]).toMatchObject({ nftId: 'emerald-ape-042', quantity: 2 })
    expect(CartSchema.parse((await mock.get('/api/cart', { guestId: GUEST })).body).items).toEqual(
      [],
    )
    // idempotente
    const again = CartSchema.parse(
      (await mock.post('/api/cart/merge', { token, body: { guestCartId: GUEST } })).body,
    )
    expect(again.items[0]?.quantity).toBe(2)
  })
})

test.describe('mock: perfil, senha e carteiras', () => {
  test('atualiza perfil com conflito por campo, avatar e senha', async ({ mock }) => {
    const token = await mock.login('ana@kurio.test')
    const profile = {
      displayName: 'Ana S.',
      username: 'ana',
      email: 'bruno@kurio.test',
      ensName: 'anasouza',
      walletNickname: 'Principal',
    }
    const conflict = await mock.patch('/api/me/profile', { token, body: profile })
    expect(conflict.status).toBe(409)
    expect(ProblemSchema.parse(conflict.body).errors?.[0]?.field).toBe('email')

    const saved = await mock.patch('/api/me/profile', {
      token,
      body: { ...profile, email: 'ana.nova@kurio.test' },
    })
    expect(saved.status).toBe(200)

    const png =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=='
    const avatar = await mock.put('/api/me/avatar', { token, body: { dataUrl: png } })
    expect(z.object({ avatarUrl: z.string() }).parse(avatar.body).avatarUrl).toBe(png)
    const bad = await mock.put('/api/me/avatar', {
      token,
      body: { dataUrl: 'data:text/html;base64,AAAA' },
    })
    expect(bad.status).toBe(422)

    const wrongCurrent = await mock.post('/api/me/password', {
      token,
      body: { currentPassword: 'errada123', newPassword: 'NovaSenha123' },
    })
    expect(wrongCurrent.status).toBe(422)
    expect(ProblemSchema.parse(wrongCurrent.body).errors?.[0]?.field).toBe('currentPassword')

    const changed = await mock.post('/api/me/password', {
      token,
      body: { currentPassword: 'Kurio#2026', newPassword: 'NovaSenha123' },
    })
    expect(changed.status).toBe(204)
    // o e-mail foi trocado antes: o login novo usa o e-mail novo e a senha nova
    expect((await mock.login('ana.nova@kurio.test', 'NovaSenha123')).length).toBeGreaterThan(10)
  })

  test('carteiras: papel único, atualização, conexão e desconexão', async ({ mock }) => {
    const token = await mock.login('bruno@kurio.test')
    const wallet = {
      displayName: 'Bruno Lima',
      nickname: 'Reserva',
      profileName: 'Bruno Colecionador',
      network: 'ethereum',
      address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      walletType: 'metamask',
      email: 'bruno@kurio.test',
      ensName: 'brunolima',
      referralCode: 'KURIO-BRUNO',
    }
    const duplicate = await mock.post('/api/me/wallets', {
      token,
      body: { ...wallet, role: 'primary' },
    })
    expect(duplicate.status).toBe(409)
    expect(ProblemSchema.parse(duplicate.body).code).toBe('WALLET_ROLE_TAKEN')

    const badAddress = await mock.post('/api/me/wallets', {
      token,
      body: { ...wallet, role: 'secondary', address: '0x123' },
    })
    expect(badAddress.status).toBe(422)
    expect(ProblemSchema.parse(badAddress.body).errors?.[0]?.field).toBe('address')

    const created = await mock.post('/api/me/wallets', {
      token,
      body: { ...wallet, role: 'secondary' },
    })
    expect(created.status).toBe(201)
    const id = z.object({ id: z.string() }).parse(created.body).id

    const connected = await mock.post(`/api/me/wallets/${id}/connect`, { token })
    expect(z.object({ connection: z.string() }).parse(connected.body).connection).toBe('connected')
    const disconnected = await mock.post(`/api/me/wallets/${id}/disconnect`, { token })
    expect(z.object({ connection: z.string() }).parse(disconnected.body).connection).toBe(
      'disconnected',
    )
  })
})

test.describe('mock: reset e persistência', () => {
  test('o estado persiste no refresh e o reset restaura o cenário conhecido', async ({ mock }) => {
    await mock.post('/api/cart/items', {
      guestId: GUEST,
      body: { nftId: 'emerald-ape-042', editionId: 'ed-1-10', quantity: 1 },
    })
    await mock.call('PATCH', '/__mock/nfts/emerald-ape-042', { body: { price: '9.99' } })

    await mock.reload()
    expect(NftSchema.parse((await mock.get('/api/nfts/emerald-ape-042')).body).price).toBe('9.99')

    const state = await mock.post('/__mock/reset')
    expect(state.status).toBe(200)
    expect(NftSchema.parse((await mock.get('/api/nfts/emerald-ape-042')).body)).toMatchObject({
      price: '1.19',
      version: 1,
    })
    expect(CartSchema.parse((await mock.get('/api/cart', { guestId: GUEST })).body).items).toEqual(
      [],
    )
  })

  test('trocar de cenário carrega outro conjunto de dados', async ({ mock }) => {
    await mock.post('/__mock/scenario', { body: { id: 'empty-catalog' } })
    expect(NftPageSchema.parse((await mock.get('/api/nfts')).body).total).toBe(0)
    expect((await mock.post('/__mock/scenario', { body: { id: 'inexistente' } })).status).toBe(422)
  })
})

test.describe('cenário: empty-catalog', () => {
  test.use({ scenario: 'empty-catalog' })
  test('catálogo vazio mantém os contratos', async ({ mock }) => {
    const page = NftPageSchema.parse((await mock.get('/api/nfts')).body)
    expect(page).toMatchObject({ items: [], total: 0, priceRange: { min: '0', max: '0' } })
  })
})

test.describe('cenário: server-errors', () => {
  test.use({ scenario: 'server-errors' })
  test('as 2 primeiras chamadas falham com 503 e a 3ª responde', async ({ mock }) => {
    // parte de uma página que não consulta o catálogo (a home gastaria as falhas do cenário)
    await mock.start('/carrinho')
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const failed = await mock.get('/api/nfts')
      expect(failed.status).toBe(503)
      expect(ProblemSchema.parse(failed.body).code).toBe('UNAVAILABLE')
    }
    expect((await mock.get('/api/nfts')).status).toBe(200)
  })
})

test.describe('cenário: forbidden', () => {
  test.use({ scenario: 'forbidden' })
  test('carteiras respondem 403 para quem está autenticado', async ({ mock }) => {
    const token = await mock.login('ana@kurio.test')
    const response = await mock.get('/api/me/wallets', { token })
    expect(response.status).toBe(403)
    expect(ProblemSchema.parse(response.body).code).toBe('FORBIDDEN')
  })
})

test.describe('cenário: register-conflict', () => {
  test.use({ scenario: 'register-conflict' })
  test('todo cadastro responde conflito de e-mail', async ({ mock }) => {
    const response = await mock.post('/api/auth/register', {
      body: { username: 'novo', email: 'novo@kurio.test', password: 'Segredo123' },
    })
    expect(response.status).toBe(409)
  })
})

test.describe('cenário: session-expired', () => {
  test.use({ scenario: 'session-expired' })
  test('a sessão expira após 3 requisições autenticadas', async ({ mock }) => {
    const token = await mock.login('ana@kurio.test')
    for (let index = 0; index < 3; index += 1) {
      expect((await mock.get('/api/me/profile', { token })).status).toBe(200)
    }
    const expired = await mock.get('/api/me/profile', { token })
    expect(expired.status).toBe(401)
    expect(ProblemSchema.parse(expired.body).code).toBe('SESSION_EXPIRED')
  })
})

test.describe('cenário: offline', () => {
  test.use({ scenario: 'offline' })
  test('toda requisição falha por falta de conexão', async ({ mock, page }) => {
    await mock.start()
    const outcome = await page.evaluate(() =>
      fetch('/api/nfts').then(
        () => 'respondeu',
        () => 'falhou',
      ),
    )
    expect(outcome).toBe('falhou')
  })
})
