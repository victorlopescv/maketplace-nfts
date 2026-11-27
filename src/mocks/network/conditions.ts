import { currentScenario } from '../db/database'
import { runtime } from '../db/runtime'

export type NetworkOutcome = { kind: 'ok' } | { kind: 'offline' } | { kind: 'fail'; status: number }

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

function pathOf(request: Request): string {
  return new URL(request.url).pathname
}

/** Falhas injetadas em tempo de execução (`/__mock/failures`): disparam `times` vezes. */
function injectedFailure(request: Request): number | null {
  const path = pathOf(request)
  for (const rule of runtime.injected()) {
    const sameMethod = rule.method === undefined || rule.method === request.method
    if (rule.remaining > 0 && sameMethod && path.startsWith(rule.match)) {
      rule.remaining -= 1
      return rule.status
    }
  }
  return null
}

/** Falhas do cenário: as primeiras `times` chamadas que casam. */
function scenarioFailure(request: Request): number | null {
  const path = pathOf(request)
  for (const rule of currentScenario().network.failures) {
    const sameMethod = rule.method === undefined || rule.method === request.method
    if (!sameMethod || !path.startsWith(rule.match)) continue
    const hits = runtime.hitFailure(`${rule.method ?? '*'} ${rule.match}`)
    if (hits <= rule.times) return rule.status
  }
  return null
}

/** Latência: fixa nas regras `delayFirst`; senão, variável e reproduzível pela semente. */
function latencyFor(request: Request): number {
  const scenario = currentScenario()
  const path = pathOf(request)
  for (const rule of scenario.network.delayFirst) {
    if (path.startsWith(rule.match) && runtime.hitDelay(rule.match) <= rule.count) return rule.ms
  }
  const { min, max } = scenario.network.latencyMs
  return Math.round(min + runtime.rng(scenario.seed)() * (max - min))
}

/** Aplica as condições de rede do cenário: latência, offline e erros HTTP. */
export async function applyNetworkConditions(request: Request): Promise<NetworkOutcome> {
  if (currentScenario().network.offline) return { kind: 'offline' }
  await delay(latencyFor(request))
  const status = injectedFailure(request) ?? scenarioFailure(request)
  return status === null ? { kind: 'ok' } : { kind: 'fail', status }
}
