import { defineConfig } from '@playwright/test'

// E2E_BASE_URL aponta para um servidor já no ar (ex.: `pnpm dev` em :5173).
// Sem ela, sobe o build de demonstração em :4173 (o mesmo que o deploy publica).
const externalBaseUrl = process.env.E2E_BASE_URL
const baseURL = externalBaseUrl ?? 'http://localhost:4173'

export default defineConfig({
  testDir: './e2e',
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{testFilePath}/{arg}{ext}',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [['html', { open: 'never' }], ['list']],
  expect: {
    // Animações param, o cursor some e só diferença real (não ruído de antialiasing) reprova.
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.01 },
  },
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'chromium-mobile',
      use: {
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  ...(externalBaseUrl
    ? {}
    : {
        webServer: {
          command: 'pnpm build:demo && pnpm preview',
          url: baseURL,
          reuseExistingServer: true,
          timeout: 180_000,
        },
      }),
})
