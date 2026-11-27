import { expect, test as base, type Page } from '@playwright/test'

import { SessionSchema } from '../../src/contracts'

export const PASSWORD = 'Kurio#2026'

export interface ApiResponse {
  status: number
  contentType: string | null
  body: unknown
}

export interface ApiOptions {
  body?: unknown
  token?: string
  guestId?: string
  headers?: Record<string, string>
}

/**
 * Cliente da API simulada para os testes: dispara `fetch` DENTRO da página, então a chamada
 * passa pelo service worker do MSW e pelos handlers reais (nunca por atalhos no cache).
 */
export class MockApi {
  private ready = false
  private readonly page: Page

  constructor(page: Page) {
    this.page = page
  }

  private async waitForWorker(): Promise<void> {
    // O service worker controla a página antes de o MSW começar a responder: sonda a API de
    // controle até ela devolver JSON (e não o index.html do fallback do SPA).
    await expect
      .poll(() =>
        this.page.evaluate(async () => {
          if (navigator.serviceWorker.controller === null) return false
          const response = await fetch('/__mock/state')
          return response.headers.get('content-type')?.includes('json') ?? false
        }),
      )
      .toBe(true)
    this.ready = true
  }

  /** Abre o app e espera o service worker assumir o controle (mocks ativos). */
  async start(path = '/'): Promise<void> {
    await this.page.goto(path)
    await this.waitForWorker()
  }

  /** Recarrega a página (o estado do mock deve sobreviver) e espera os mocks. */
  async reload(): Promise<void> {
    await this.page.reload()
    await this.waitForWorker()
  }

  async call(method: string, path: string, options: ApiOptions = {}): Promise<ApiResponse> {
    if (!this.ready) {
      // Página já aberta pelo teste: só espera os mocks (navegar de novo apagaria a URL dele).
      if (this.page.url() === 'about:blank') await this.start()
      else await this.waitForWorker()
    }
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (options.token) headers.Authorization = `Bearer ${options.token}`
    if (options.guestId) headers['X-Guest-Cart'] = options.guestId
    Object.assign(headers, options.headers ?? {})
    return this.page.evaluate(
      async ({ method, path, headers, body }) => {
        const response = await fetch(path, {
          method,
          headers,
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        })
        const text = await response.text()
        const parsed: unknown = text ? JSON.parse(text) : null
        return {
          status: response.status,
          contentType: response.headers.get('content-type'),
          body: parsed,
        }
      },
      { method, path, headers, body: options.body },
    )
  }

  get(path: string, options?: ApiOptions): Promise<ApiResponse> {
    return this.call('GET', path, options)
  }

  post(path: string, options?: ApiOptions): Promise<ApiResponse> {
    return this.call('POST', path, options)
  }

  put(path: string, options?: ApiOptions): Promise<ApiResponse> {
    return this.call('PUT', path, options)
  }

  patch(path: string, options?: ApiOptions): Promise<ApiResponse> {
    return this.call('PATCH', path, options)
  }

  delete(path: string, options?: ApiOptions): Promise<ApiResponse> {
    return this.call('DELETE', path, options)
  }

  /** Login pela API (credenciais fictícias do README) e devolve o token. */
  async login(email: string, password = PASSWORD): Promise<string> {
    const response = await this.post('/api/auth/login', { body: { email, password } })
    expect(response.status).toBe(200)
    return SessionSchema.parse(response.body).token
  }
}

interface Fixtures {
  /** Cenário do mock para o teste (`test.use({ scenario: 'slow' })`). */
  scenario: string
  mock: MockApi
}

export const test = base.extend<Fixtures>({
  scenario: ['default', { option: true }],

  // Estado isolado: contexto novo por teste (localStorage vazio) + cenário escolhido.
  page: async ({ page, scenario }, use) => {
    await page.addInitScript((id) => {
      try {
        localStorage.setItem('kurio:mock:scenario', id)
      } catch {
        // sem storage: usa o cenário padrão
      }
    }, scenario)
    await use(page)
  },

  mock: async ({ page }, use) => {
    await use(new MockApi(page))
  },
})

export { expect }
