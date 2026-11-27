// Configuração comum da auditoria (enunciado §10): build de demonstração (mocks ligados, cenário
// padrão), 3 medições por página e perfil, relatórios HTML/JSON em `lighthouse/reports/<perfil>/`.
const PORT = 4173
const URLS = [`http://localhost:${PORT}/`, `http://localhost:${PORT}/nft/emerald-ape-042`]

/** Metas do enunciado; a mediana das 3 execuções é a que vale. */
const TARGETS = {
  'categories:performance': ['error', { minScore: 0.9, aggregationMethod: 'median-run' }],
  'categories:accessibility': ['error', { minScore: 0.95, aggregationMethod: 'median-run' }],
  'categories:best-practices': ['error', { minScore: 0.95, aggregationMethod: 'median-run' }],
  'categories:seo': ['error', { minScore: 0.9, aggregationMethod: 'median-run' }],
}

/** @param {'mobile' | 'desktop'} profile */
function createConfig(profile) {
  return {
    ci: {
      collect: {
        url: URLS,
        numberOfRuns: 3,
        startServerCommand: `pnpm build:demo && pnpm preview`,
        startServerReadyPattern: 'Local',
        startServerReadyTimeout: 180000,
        settings: {
          preset: profile === 'desktop' ? 'desktop' : undefined,
          // Chromium do contêiner roda como root: sem sandbox. Não afeta a pontuação.
          chromeFlags: '--no-sandbox --headless=new',
          onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
        },
      },
      assert: { assertions: TARGETS },
      upload: { target: 'filesystem', outputDir: `lighthouse/reports/${profile}` },
    },
  }
}

module.exports = { createConfig }
