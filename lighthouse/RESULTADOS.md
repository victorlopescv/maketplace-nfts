# Resultados do Lighthouse

Mediana de 3 execuções por página e perfil (enunciado §10). Build `pnpm build:demo` servido por `vite preview`, cenário padrão dos mocks (mocks ligados, imagens, fontes e funcionalidades completas, sem simplificações para a pontuação).

- Lighthouse: 13.6.0
- Navegador: Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36
- Condições: mobile = emulação padrão do Lighthouse (4x CPU, rede 4G simulada); desktop = preset `desktop`.
- Relatórios HTML/JSON: `lighthouse/reports/<perfil>/`. Reproduza com `pnpm lighthouse`.

## Mobile

| Página | Execuções | Performance (≥90) | Acessibilidade (≥95) | Boas práticas (≥95) | SEO (≥90) | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 3 | 89 ⚠️ | 100 | 100 | 100 | 3.49 s | 0.056 | 129 ms |
| `/nft/emerald-ape-042` | 3 | 88 ⚠️ | 100 | 100 | 100 | 3.47 s | 0.000 | 198 ms |

## Desktop

| Página | Execuções | Performance (≥90) | Acessibilidade (≥95) | Boas práticas (≥95) | SEO (≥90) | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 3 | 100 | 100 | 100 | 100 | 0.75 s | 0.001 | 0 ms |
| `/nft/emerald-ape-042` | 3 | 100 | 100 | 100 | 100 | 0.73 s | 0.026 | 0 ms |

## Justificativa (Performance mobile abaixo de 90)

Se a mediana de Performance no mobile aparecer abaixo de 90, a causa é o custo de executar o "backend" no navegador, não imagem, fonte ou funcionalidade:

- **LCP simulado de ~3,5 s** (4x CPU, 4G simulado): o app baixa e executa ~740 KB de JS (entrada) e ~200 KB do MSW antes de a primeira API responder; a imagem do LCP só começa depois da cadeia app → mocks → service worker → API → imagem. Com backend real, essa cadeia some. No navegador sem throttling o LCP real é ~0,4 s, e no desktop o score é 100.
- **TBT de 130 a 200 ms**: avaliação do bundle e do MSW no CPU 4x mais lento.
- **Variação entre medições**: ±1 a 2 pontos com a mesma build. A migração para componentes shadcn/ui somou ~4 KB ao JS inicial.
- O que já foi feito sem remover nada: `modulepreload` do chunk dos mocks, modal de login sob demanda, Socket.IO dinâmico, zod sem JIT e poda da tabela de sufixos públicos do `tldts` (ver `ARCHITECTURE.md` §10).
