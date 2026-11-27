import { DEFAULT_SCENARIO_ID, SCENARIOS, getScenario } from '../scenarios'
import type { Scenario } from '../scenarios/types'
import { runtime } from './runtime'
import { SEED_VERSION, buildSeed } from './seed'
import type { DbState } from './types'

const SCENARIO_KEY = 'kurio:mock:scenario'
const stateKey = (scenarioId: string): string => `kurio:mock:v${SEED_VERSION}:${scenarioId}`

let state: DbState | null = null
let scenario: Scenario = getScenario(DEFAULT_SCENARIO_ID)
let loading: Promise<void> | null = null

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Sem persistência (modo privado ou cota): o mock segue só em memória.
  }
}

function isDbState(value: unknown, scenarioId: string): value is DbState {
  if (typeof value !== 'object' || value === null) return false
  return (
    'seedVersion' in value &&
    value.seedVersion === SEED_VERSION &&
    'scenarioId' in value &&
    value.scenarioId === scenarioId &&
    'nfts' in value &&
    'users' in value
  )
}

/** Cenário ativo: `?scenario=` (persiste) > último escolhido > padrão. */
function resolveScenarioId(): string {
  const fromUrl = new URLSearchParams(location.search).get('scenario')
  if (fromUrl && SCENARIOS.has(fromUrl)) {
    writeStorage(SCENARIO_KEY, fromUrl)
    return fromUrl
  }
  const stored = readStorage(SCENARIO_KEY)
  return stored && SCENARIOS.has(stored) ? stored : DEFAULT_SCENARIO_ID
}

async function load(forcedScenarioId?: string): Promise<void> {
  scenario = getScenario(forcedScenarioId ?? resolveScenarioId())
  const raw = readStorage(stateKey(scenario.id))
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (isDbState(parsed, scenario.id)) {
        state = parsed
        return
      }
    } catch {
      // JSON corrompido: recria a partir da seed.
    }
  }
  state = await buildSeed(scenario)
  commit()
}

const readyHooks: (() => void)[] = []

/** Registra algo a executar sempre que o banco termina de carregar (ex.: religar timers de pedidos). */
export function onReady(hook: () => void): void {
  readyHooks.push(hook)
}

function runReadyHooks(): void {
  for (const hook of readyHooks) hook()
}

/** Todo handler espera isto antes de tocar no banco. */
export function whenReady(): Promise<void> {
  loading ??= load().then(runReadyHooks)
  return loading
}

export function db(): DbState {
  if (!state) throw new Error('Banco do mock ainda não inicializado')
  return state
}

export function currentScenario(): Scenario {
  return scenario
}

/** Persiste o estado (chamado após toda escrita). */
export function commit(): void {
  if (state) writeStorage(stateKey(scenario.id), JSON.stringify(state))
}

/** Id determinístico por contador (`cart-line-4`). */
export function nextId(prefix: string): string {
  const current = db()
  current.seq += 1
  return `${prefix}-${current.seq}`
}

/** Restaura o cenário atual ao estado conhecido da seed. */
export async function resetDb(): Promise<void> {
  runtime.reset()
  state = await buildSeed(scenario)
  commit()
}

/** Troca de cenário: carrega o estado persistido dele (ou a seed). */
export async function switchScenario(id: string): Promise<void> {
  writeStorage(SCENARIO_KEY, id)
  runtime.reset()
  loading = load(id).then(runReadyHooks)
  await loading
}
