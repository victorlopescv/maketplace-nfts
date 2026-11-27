import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import { z } from 'zod'

const VercelConfigSchema = z.object({
  headers: z.array(
    z.object({ source: z.string(), headers: z.array(z.object({ key: z.string(), value: z.string() })) }),
  ),
})

/** Headers de segurança do `vercel.json` (fonte única): o preview e os E2E usam os mesmos da produção. */
function securityHeaders(): Record<string, string> {
  const raw: unknown = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
  const rule = VercelConfigSchema.parse(raw).headers.find((item) => item.source === '/(.*)')
  return Object.fromEntries((rule?.headers ?? []).map(({ key, value }) => [key, value]))
}

/**
 * Preload do chunk dos mocks (e do msw, que ele importa). Sem isso o navegador só o descobre depois
 * de executar o `index.js`, e a cadeia `entry → mocks → msw → worker → API → imagem` alonga o LCP.
 * Com o `<link rel="modulepreload">` ele desce em paralelo ao entry. As rotas ficam de fora de
 * propósito: pré-carregar todas anularia o code splitting e disputaria banda com o caminho crítico.
 */
function preloadMocksChunk(): Plugin {
  return {
    name: 'preload-mocks-chunk',
    transformIndexHtml: {
      order: 'post',
      handler(_html, context) {
        const bundle = context.bundle
        if (!bundle) return []
        const entry = Object.values(bundle).find((item) => item.type === 'chunk' && item.isEntry)
        if (entry?.type !== 'chunk') return []

        const isMocksChunk = (fileName: string): boolean => fileName.includes('enable-mocks')
        // enable-mocks → (estático) deps e (dinâmico) o msw/browser, que ele carrega em seguida
        const files = new Set<string>()
        const collect = (fileName: string): void => {
          const chunk = bundle[fileName]
          if (chunk?.type !== 'chunk' || files.has(fileName) || fileName === entry.fileName) return
          files.add(fileName)
          chunk.imports.forEach(collect)
          if (isMocksChunk(fileName)) chunk.dynamicImports.forEach(collect)
        }
        entry.dynamicImports
          .filter(isMocksChunk)
          .forEach(collect)

        return [...files].map((fileName) => ({
          tag: 'link',
          attrs: { rel: 'modulepreload', crossorigin: true, href: `/${fileName}` },
          injectTo: 'head',
        }))
      },
    },
  }
}

export default defineConfig({
  plugins: [
    // A ordem importa: o plugin do Router vem antes do React.
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    preloadMocksChunk(),
  ],
  // Sourcemaps em produção: depuração e a auditoria de boas práticas do Lighthouse as exigem.
  build: { sourcemap: true },
  preview: { headers: securityHeaders() },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      tldts: fileURLToPath(new URL('./src/mocks/shims/tldts.ts', import.meta.url)),
    },
  },
})
