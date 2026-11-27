import { z } from 'zod'

// Mensagens padrão do zod em pt-BR (os schemas ainda sobrescrevem as específicas).
// `jitless`: o zod 4 sonda `new Function` para compilar validadores; sob a nossa CSP (sem
// 'unsafe-eval') isso vira erro no console. Sem o JIT a validação é a mesma, e a CSP continua estrita.
z.config({ ...z.locales.pt(), jitless: true })
