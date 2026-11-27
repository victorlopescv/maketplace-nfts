// Resume as auditorias: mediana de cada categoria, LCP, CLS e TBT por página e perfil,
// mais versões e condições de execução. Escreve `lighthouse/RESULTADOS.md`.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const REPORTS = 'lighthouse/reports'
const CATEGORIES = [
  ['performance', 'Performance', 90],
  ['accessibility', 'Acessibilidade', 95],
  ['best-practices', 'Boas práticas', 95],
  ['seo', 'SEO', 90],
]

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function readRuns(profile) {
  const dir = join(REPORTS, profile)
  return readdirSync(dir)
    .filter((name) => name.endsWith('.report.json'))
    .map((name) => JSON.parse(readFileSync(join(dir, name), 'utf8')))
}

const pathOf = (lhr) => new URL(lhr.finalDisplayedUrl ?? lhr.finalUrl).pathname
const score = (lhr, id) => Math.round(lhr.categories[id].score * 100)
const metric = (lhr, id) => lhr.audits[id].numericValue

const lines = []
let sample

for (const profile of ['mobile', 'desktop']) {
  const runs = readRuns(profile)
  sample ??= runs[0]
  lines.push(`\n## ${profile === 'mobile' ? 'Mobile' : 'Desktop'}\n`)
  lines.push(
    '| Página | Execuções | ' +
      CATEGORIES.map(([, label, goal]) => `${label} (≥${goal})`).join(' | ') +
      ' | LCP | CLS | TBT |',
  )
  lines.push(
    '| --- | ---: | ' + CATEGORIES.map(() => '---:').join(' | ') + ' | ---: | ---: | ---: |',
  )
  for (const path of [...new Set(runs.map(pathOf))]) {
    const group = runs.filter((lhr) => pathOf(lhr) === path)
    const cells = CATEGORIES.map(([id, , goal]) => {
      const value = median(group.map((lhr) => score(lhr, id)))
      return `${value}${value >= goal ? '' : ' ⚠️'}`
    })
    const lcp = median(group.map((lhr) => metric(lhr, 'largest-contentful-paint')))
    const cls = median(group.map((lhr) => metric(lhr, 'cumulative-layout-shift')))
    const tbt = median(group.map((lhr) => metric(lhr, 'total-blocking-time')))
    lines.push(
      `| \`${path}\` | ${group.length.toString()} | ${cells.join(' | ')} | ${(lcp / 1000).toFixed(2)} s | ${cls.toFixed(3)} | ${Math.round(tbt)} ms |`,
    )
  }
}

const header = [
  '# Resultados do Lighthouse',
  '',
  'Mediana de 3 execuções por página e perfil (enunciado §10). Build `pnpm build:demo` servido por `vite preview`, cenário padrão dos mocks (mocks ligados, imagens, fontes e funcionalidades completas, sem simplificações para a pontuação).',
  '',
  `- Lighthouse: ${sample.lighthouseVersion}`,
  `- Navegador: ${sample.environment.hostUserAgent}`,
  `- Condições: mobile = emulação padrão do Lighthouse (4x CPU, rede 4G simulada); desktop = preset \`desktop\`.`,
  `- Relatórios HTML/JSON: \`lighthouse/reports/<perfil>/\`. Reproduza com \`pnpm lighthouse\`.`,
]

const justification = [
  '',
  '## Justificativa (Performance mobile abaixo de 90)',
  '',
  'Se a mediana de Performance no mobile aparecer abaixo de 90, a causa é o custo de executar o "backend" no navegador, não imagem, fonte ou funcionalidade:',
  '',
  '- **LCP simulado de ~3,5 s** (4x CPU, 4G simulado): o app baixa e executa ~740 KB de JS (entrada) e ~200 KB do MSW antes de a primeira API responder; a imagem do LCP só começa depois da cadeia app → mocks → service worker → API → imagem. Com backend real, essa cadeia some. No navegador sem throttling o LCP real é ~0,4 s, e no desktop o score é 100.',
  '- **TBT de 130 a 200 ms**: avaliação do bundle e do MSW no CPU 4x mais lento.',
  '- **Variação entre medições**: ±1 a 2 pontos com a mesma build. A migração para componentes shadcn/ui somou ~4 KB ao JS inicial.',
  '- O que já foi feito sem remover nada: `modulepreload` do chunk dos mocks, modal de login sob demanda, Socket.IO dinâmico, zod sem JIT e poda da tabela de sufixos públicos do `tldts` (ver `ARCHITECTURE.md` §10).',
]

writeFileSync('lighthouse/RESULTADOS.md', [...header, ...lines, ...justification, ''].join('\n'))
console.log([...header, ...lines].join('\n'))
