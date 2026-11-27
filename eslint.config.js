import js from '@eslint/js'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Fronteiras (docs/handoff.md §2): routes → features → shared/contracts.
// Só main.tsx importa src/mocks; o mock só importa contracts e shared/lib/eth.
const banMocks = [
  {
    group: ['@/mocks', '@/mocks/*', '**/mocks/*', '**/mocks'],
    message: 'Só main.tsx importa src/mocks.',
  },
]
const restrict = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns: [...banMocks, ...patterns] }],
})

export default tseslint.config(
  {
    ignores: [
      'dist',
      'playwright-report',
      'test-results',
      'docs',
      'node_modules',
      'lighthouse',
      'public/mockServiceWorker.js',
      'src/routeTree.gen.ts',
      'src/components/ui', // gerado pelo CLI do shadcn
      '**/*-snapshots',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  jsxA11y.flatConfigs.recommended,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: {
        project: ['./tsconfig.app.json', './tsconfig.node.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { 'react-refresh': reactRefresh },
    rules: {
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      // `throw notFound()` é o padrão oficial do TanStack Router (não herda de Error).
      '@typescript-eslint/only-throw-error': [
        'error',
        {
          allow: [
            { from: 'package', package: '@tanstack/router-core', name: 'NotFoundError' },
            { from: 'package', package: '@tanstack/router-core', name: 'Redirect' },
          ],
        },
      ],
      // Padrão do projeto (docs/estrutura-e-padroes.md §3): `type` para formas e uniões.
      '@typescript-eslint/consistent-type-definitions': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      // Crasha (typescript-eslint 8.74) no `declare module` do Router; regra só estilística.
      '@typescript-eslint/unified-signatures': 'off',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  // Rotas exportam `Route` (não é componente).
  { files: ['src/routes/**'], rules: { 'react-refresh/only-export-components': 'off' } },
  // ---- Fronteiras por camada (blocos disjuntos: cada um repete banMocks) ----
  {
    files: ['src/routes/**', 'src/app/**', 'src/components/**', 'src/lib/**', 'src/spike.tsx'],
    rules: restrict(),
  },
  {
    files: ['src/features/**'],
    rules: restrict(
      { group: ['@/routes', '@/routes/*'], message: 'features não importam routes.' },
      {
        group: ['@/features/*/*'],
        message: 'Importe outra feature só pela API pública (index.ts).',
      },
    ),
  },
  {
    files: ['src/shared/**'],
    rules: restrict({
      group: ['@/features', '@/features/*', '@/routes', '@/routes/*'],
      message: 'shared não depende de features nem de routes.',
    }),
  },
  {
    files: ['src/contracts/**'],
    rules: restrict({
      group: ['@/features*', '@/routes*', '@/shared*', '@/app*'],
      message: 'contracts só depende de zod.',
    }),
  },
  {
    files: ['src/mocks/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/features*',
                '@/routes*',
                '@/app*',
                '@/components*',
                '@/shared/api*',
                '@/shared/realtime*',
                '@/shared/session*',
                '@/shared/components*',
                '@/shared/hooks*',
              ],
              message: 'O mock só importa contracts e shared/lib/eth.',
            },
          ],
        },
      ],
    },
  },
  // Fixtures do Playwright usam `use(...)` (não é o hook do React).
  { files: ['e2e/**'], rules: { 'react-hooks/rules-of-hooks': 'off' } },
  // Configs e testes rodam no Node.
  {
    files: [
      '*.config.{js,ts}',
      'vite.config.ts',
      'playwright.config.ts',
      'e2e/**',
      'lighthouse/**',
    ],
    languageOptions: { globals: { ...globals.node } },
  },
  { files: ['**/*.{js,cjs}'], ...tseslint.configs.disableTypeChecked },
)
