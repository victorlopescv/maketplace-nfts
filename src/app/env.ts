import { z } from 'zod'

const schema = z.object({
  MODE: z.string(),
  VITE_ENABLE_MOCKS: z.enum(['true', 'false']).default('false'),
  VITE_API_URL: z.string().default('/api'),
  VITE_SOCKET_URL: z.string().default(''),
})

const raw = schema.parse(import.meta.env)

export const env = {
  /** Mocks ligados por variável ou pelo modo "demo" (pnpm dev / build:demo). */
  enableMocks: raw.VITE_ENABLE_MOCKS === 'true' || raw.MODE === 'demo',
  apiUrl: raw.VITE_API_URL,
  /** Vazio = mesma origem do app. */
  socketUrl: raw.VITE_SOCKET_URL,
} as const
