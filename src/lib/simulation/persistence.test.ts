import { describe, expect, it } from "vitest"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { simulationEngine } from "@/lib/simulation/engine-v2"
import { migratePersistedSimulation } from "@/lib/simulation/persistence"

describe("versioned local persistence", () => {
  it("preserves a valid Phase 2 playthrough", () => {
    const playthrough = simulationEngine.start(founderScenario)
    expect(migratePersistedSimulation({ playthrough }, 2).playthrough).toEqual(playthrough)
  })

  it("safely resets Phase 1 and malformed payloads", () => {
    expect(migratePersistedSimulation({ worldState: { cash: 12 } }, 1).playthrough).toBeNull()
    expect(migratePersistedSimulation({ playthrough: { version: 2, worldState: null } }, 2).playthrough).toBeNull()
    expect(migratePersistedSimulation("corrupt", 2).playthrough).toBeNull()
  })

  it("normalizes invalid numeric values in otherwise valid saves", () => {
    const playthrough = simulationEngine.start(founderScenario)
    playthrough.worldState.metrics.customerTrust = 900
    playthrough.worldState.company.cash = Number.NaN
    const migrated = migratePersistedSimulation({ playthrough }, 2).playthrough!
    expect(migrated.worldState.metrics.customerTrust).toBe(100)
    expect(migrated.worldState.company.cash).toBe(0)
  })
})

