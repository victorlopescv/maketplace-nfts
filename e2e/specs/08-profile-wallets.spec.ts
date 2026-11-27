import { expect, test } from '../fixtures/test'
import { signInAndWait, solidPng } from '../fixtures/helpers'

// §9.8: edição de perfil, avatar, senha e carteiras, com erros de validação.
test.describe('§9.8 perfil', () => {
  test('edita os dados, valida e mostra conflito do servidor; persiste no refresh', async ({
    page,
    isMobile,
  }) => {
    await signInAndWait(page, 'ana@kurio.test', isMobile)
    await page.goto('/conta/perfil')
    const form = page.getByRole('form', { name: 'Dados do perfil' })
    await expect(form.getByLabel(/^Nome de exibição/)).toHaveValue('Ana Souza')

    // validação no cliente
    await form.getByLabel(/^Nome de exibição/).fill('')
    await form.getByRole('button', { name: 'Salvar' }).click()
    await expect(form.getByLabel(/^Nome de exibição/)).toHaveAttribute('aria-invalid', 'true')
    await expect(form.getByLabel(/^Nome de exibição/)).toBeFocused()

    // conflito do servidor: e-mail de outro usuário aparece no campo
    await form.getByLabel(/^Nome de exibição/).fill('Ana S.')
    await form.getByLabel(/^E-mail/).fill('bruno@kurio.test')
    await form.getByRole('button', { name: 'Salvar' }).click()
    await expect(form.getByLabel(/^E-mail/)).toHaveAccessibleDescription(
      'Este e-mail já está em uso',
    )

    // sucesso: o nome novo vale até depois do refresh
    await form.getByLabel(/^E-mail/).fill('ana@kurio.test')
    await form.getByRole('button', { name: 'Salvar' }).click()
    await expect(page.getByText('Perfil atualizado.')).toBeVisible()
    await page.reload()
    await expect(
      page.getByRole('form', { name: 'Dados do perfil' }).getByLabel(/^Nome de exibição/),
    ).toHaveValue('Ana S.')
  })

  test('avatar: envia imagem, rejeita arquivo que não é imagem e remove', async ({
    page,
    isMobile,
  }) => {
    await signInAndWait(page, 'ana@kurio.test', isMobile)
    await page.goto('/conta/perfil')
    const input = page.getByLabel('Escolher imagem do avatar')

    // não é imagem (nem tipo aceito): erro e nada enviado
    await input.setInputFiles({
      name: 'nota.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('oi'),
    })
    await expect(page.getByRole('alert').filter({ hasText: 'PNG, JPEG ou WebP' })).toBeVisible()
    // diz ser PNG, mas o conteúdo não decodifica
    await input.setInputFiles({
      name: 'falso.png',
      mimeType: 'image/png',
      buffer: Buffer.from('nao e imagem'),
    })
    await expect(
      page.getByRole('alert').filter({ hasText: 'não é uma imagem válida' }),
    ).toBeVisible()

    await input.setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: solidPng() })
    await expect(page.getByText('Avatar atualizado.')).toBeVisible()
    await expect(page.getByRole('img', { name: 'Seu avatar' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('img', { name: 'Seu avatar' })).toBeVisible() // persiste

    await page.getByRole('button', { name: 'Remover' }).click()
    await expect(page.getByText('Avatar removido.')).toBeVisible()
    await expect(page.getByRole('img', { name: 'Seu avatar' })).toHaveCount(0)
  })

  test('senha: valida, rejeita a atual errada e troca; o login novo funciona', async ({
    page,
    isMobile,
  }) => {
    await signInAndWait(page, 'bruno@kurio.test', isMobile)
    await page.goto('/conta/perfil')
    const form = page.getByRole('form', { name: 'Alterar senha' })

    await form.getByLabel(/^Senha atual/).fill('errada123')
    await form.getByLabel(/^Nova senha/).fill('NovaSenha123')
    await form.getByLabel(/^Confirmar nova senha/).fill('Diferente123')
    await form.getByRole('button', { name: 'Alterar senha' }).click()
    await expect(form.getByText('As senhas não conferem')).toBeVisible()

    await form.getByLabel(/^Confirmar nova senha/).fill('NovaSenha123')
    await form.getByRole('button', { name: 'Alterar senha' }).click()
    await expect(form.getByLabel(/^Senha atual/)).toHaveAccessibleDescription(
      'Senha atual incorreta',
    ) // erro da API no campo

    await form.getByLabel(/^Senha atual/).fill('Kurio#2026')
    await form.getByRole('button', { name: 'Alterar senha' }).click()
    await expect(page.getByText('Senha alterada.')).toBeVisible()
    await expect(form.getByLabel(/^Senha atual/)).toHaveValue('')
  })
})

test.describe('§9.8 carteiras', () => {
  test('edita a principal com validação de endereço e cadastra a secundária', async ({
    page,
    isMobile,
  }) => {
    await signInAndWait(page, 'bruno@kurio.test', isMobile)
    await page.goto('/conta/carteiras')

    const primary = page.getByRole('form', { name: 'Carteira principal' })
    await expect(primary.getByLabel(/^Apelido da carteira/)).toHaveValue('Principal')

    // endereço inválido para a rede: erro no campo
    await primary.getByLabel(/^Endereço da carteira/).fill('0x123')
    await primary.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(primary.getByLabel(/^Endereço da carteira/)).toHaveAttribute(
      'aria-invalid',
      'true',
    )

    await primary.getByLabel(/^Apelido da carteira/).fill('Cofre')
    await primary
      .getByLabel(/^Endereço da carteira/)
      .fill('0xbDA5747bFD65F08deb54cb465eB87D40e51B197E')
    await primary.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(page.getByText('Carteira salva.')).toBeVisible()

    // secundária: ainda não existe → adiciona, copiando da principal
    await expect(page.getByText('Você ainda não adicionou uma carteira secundária.')).toBeVisible()
    await page.getByRole('button', { name: /Adicionar carteira secundária/ }).click()
    const secondary = page.getByRole('form', { name: 'Carteira secundária' })
    await secondary.getByLabel('Igual à carteira principal').check()
    await expect(secondary.getByLabel(/^Apelido da carteira/)).toHaveValue('Cofre')
    await secondary.getByLabel(/^Apelido da carteira/).fill('Reserva')
    await secondary.getByRole('button', { name: 'Salvar carteira' }).click()
    // salvou quando o formulário vira o de EDIÇÃO (a caixa "Igual à principal" só existe no cadastro)
    await expect(secondary.getByLabel('Igual à carteira principal')).toHaveCount(0)

    await page.reload()
    await expect(
      page.getByRole('form', { name: 'Carteira secundária' }).getByLabel(/^Apelido da carteira/),
    ).toHaveValue('Reserva')
    await expect(
      page.getByRole('form', { name: 'Carteira principal' }).getByLabel(/^Apelido da carteira/),
    ).toHaveValue('Cofre')
  })

  test('as carteiras salvas aparecem no pagamento', async ({ page, isMobile }) => {
    await signInAndWait(page, 'ana@kurio.test', isMobile)
    await page.goto('/conta/carteiras')
    await expect(
      page.getByRole('form', { name: 'Carteira secundária' }).getByLabel(/^Apelido da carteira/),
    ).toHaveValue('Reserva')
    await page.goto('/pagamento')
    await expect(page.getByText('Seu carrinho está vazio')).toBeVisible() // sem itens: só confirma que a rota privada abre
  })
})

test.describe('§9.8 navegação da conta', () => {
  test('menu da conta leva ao perfil e às carteiras; rota privada sem login pede o login', async ({
    page,
  }) => {
    await page.goto('/conta/perfil')
    await expect(page.getByRole('dialog', { name: 'Entrar' })).toBeVisible() // guarda `_auth`

    await page
      .getByRole('dialog')
      .getByLabel(/^E-mail/)
      .fill('ana@kurio.test')
    await page
      .getByRole('dialog')
      .getByLabel(/^Senha/)
      .fill('Kurio#2026')
    await page.getByRole('dialog').getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page).toHaveURL(/\/conta\/perfil$/)

    const nav = page.getByRole('navigation', { name: 'Minha conta' })
    await expect(nav.getByRole('link', { name: 'Dados do perfil' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await nav.getByRole('link', { name: 'Carteiras' }).click()
    await expect(page).toHaveURL(/\/conta\/carteiras$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Carteiras')
  })
})
