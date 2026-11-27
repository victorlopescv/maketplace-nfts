# Resultados do Lighthouse

Mediana de 3 execuções por página e perfil (enunciado §10). Build `pnpm build:demo` servido por `vite preview`, cenário padrão dos mocks (mocks ligados, imagens, fontes e funcionalidades completas, sem simplificações para a pontuação).

- Lighthouse: 13.6.0
- Navegador: Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36
- Condições: mobile = emulação padrão do Lighthouse (4x CPU, rede 4G simulada); desktop = preset `desktop`.
- Relatórios HTML/JSON: `lighthouse/reports/<perfil>/`. Reproduza com `pnpm lighthouse`.

## Mobile

| Página | Execuções | Performance (≥90) | Acessibilidade (≥95) | Boas práticas (≥95) | SEO (≥90) | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 3 | 90 | 100 | 100 | 100 | 3.41 s | 0.056 | 93 ms |
| `/nft/emerald-ape-042` | 3 | 90 | 100 | 100 | 100 | 3.37 s | 0.000 | 168 ms |

## Desktop

| Página | Execuções | Performance (≥90) | Acessibilidade (≥95) | Boas práticas (≥95) | SEO (≥90) | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 3 | 100 | 100 | 100 | 100 | 0.74 s | 0.001 | 0 ms |
| `/nft/emerald-ape-042` | 3 | 100 | 100 | 100 | 100 | 0.73 s | 0.026 | 0 ms |
