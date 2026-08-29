import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { compileExperienceDraft } from "@/lib/creator/compiler"
import { createStorySubmission, DEMO_STORY, generateCreatorDraft } from "@/lib/creator/generator"
import { useSimulationStore } from "@/store/simulation-store"

describe("Phase 2 simulation store", () => {
  beforeEach(() => {
    localStorage.clear()
    useSimulationStore.getState().reset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("starts a clean versioned playthrough from scenario data", () => {
    useSimulationStore.getState().start()
    const session = useSimulationStore.getState()
    expect(session.playthrough?.version).toBe(2)
    expect(session.playthrough?.currentEventId).toBe(founderScenario.firstEventId)
    expect(session.playthrough?.worldState).toEqual(founderScenario.initialState)
  })

  it("processes information discovery and changes the active decision", () => {
    useSimulationStore.getState().start()
    useSimulationStore.getState().choose("investigate-incident")
    const session = useSimulationStore.getState()
    expect(session.playthrough?.currentEventId).toBe("customer-informed-response")
    expect(session.playthrough?.worldState.unlockedInformation).toContain("engineering-incident-report")
    expect(session.activeConsequence?.title).toBe("The incidents share one root cause")
  })

  it("stores visible deltas without leaking hidden state changes", () => {
    useSimulationStore.getState().start()
    useSimulationStore.getState().choose("handle-personally")
    const session = useSimulationStore.getState()
    expect(session.lastVisibleChanges.some((effect) => "path" in effect && effect.path.startsWith("hiddenState"))).toBe(false)
    expect(session.playthrough!.worldState.hiddenState.founderBurnout).toBeGreaterThan(founderScenario.initialState.hiddenState.founderBurnout)
  })

  it("accepts understood free text and refuses unknown language honestly", async () => {
    useSimulationStore.getState().start()
    await expect(useSimulationStore.getState().chooseCustom("Summon a dragon")).resolves.toBe(false)
    expect(useSimulationStore.getState().interpreterFeedback).toMatch(/isn't available yet/i)
    expect(useSimulationStore.getState().playthrough?.decisions).toHaveLength(0)
    await expect(useSimulationStore.getState().chooseCustom("Investigate the root cause first")).resolves.toBe(true)
    expect(useSimulationStore.getState().playthrough?.decisions[0].freeText).toContain("root cause")
  })

  it("reaches a state-derived ending through five anchor decisions", () => {
    useSimulationStore.getState().start()
    for (const optionId of ["handle-personally", "equity-offer", "reject-investment", "repair-operating-agreement", "stability-first"]) {
      useSimulationStore.getState().choose(optionId)
      useSimulationStore.getState().continueJourney()
    }
    const playthrough = useSimulationStore.getState().playthrough!
    expect(playthrough.status).toBe("completed")
    expect(playthrough.endingId).toBe("independent-growth")
    expect(playthrough.decisions).toHaveLength(5)
  })

  it("provides development controls for state, anchors, queued events, and full reset", () => {
    useSimulationStore.getState().start()
    useSimulationStore.getState().modifyState("relationships.rohanTrust", 18)
    useSimulationStore.getState().skipToAnchor("conflict")
    useSimulationStore.getState().triggerEvent("technical-debt-signal")
    let session = useSimulationStore.getState()
    expect(session.playthrough?.worldState.relationships.rohanTrust).toBe(18)
    expect(session.playthrough?.currentAnchorId).toBe("conflict")
    expect(session.playthrough?.currentEventId).toBe("cofounder-conflict")
    expect(session.playthrough?.eventQueue).toContain("technical-debt-signal")
    session.reset()
    session = useSimulationStore.getState()
    expect(session.playthrough).toBeNull()
    expect(session.activeConsequence).toBeNull()
    expect(session.lastVisibleChanges).toHaveLength(0)
  })

  it("opens a notification target and persists its read state", () => {
    useSimulationStore.getState().start()

    useSimulationStore.getState().openNotification("notif-1")

    const session = useSimulationStore.getState()
    expect(session.activeModule).toBe("email")
    expect(session.activeResourceId).toBe("email-1")
    expect(session.playthrough?.worldState.notifications["notif-1"].read).toBe(true)
    expect(session.playthrough?.worldState.emails["email-1"].read).toBe(true)
  })

  it("opens document notification targets atomically and ignores unknown notifications", () => {
    useSimulationStore.getState().start()
    useSimulationStore.getState().modifyState("notifications.notif-1.target", {
      module: "files",
      resourceId: "doc-incident",
    })

    useSimulationStore.getState().openNotification("notif-1")
    useSimulationStore.getState().openNotification("missing")

    const session = useSimulationStore.getState()
    expect(session.activeModule).toBe("files")
    expect(session.playthrough?.worldState.documents["doc-incident"].opened).toBe(true)
    expect(session.playthrough?.worldState.flags.readIncidentReport).toBe(true)
  })

  it("marks email and document reads in the authoritative world state", () => {
    useSimulationStore.getState().start()

    useSimulationStore.getState().openEmail("email-1")
    useSimulationStore.getState().openDocument("doc-incident")

    const session = useSimulationStore.getState()
    expect(session.playthrough?.worldState.emails["email-1"].read).toBe(true)
    expect(session.playthrough?.worldState.documents["doc-incident"].opened).toBe(true)
    expect(session.playthrough?.worldState.flags.readIncidentReport).toBe(true)
    expect(session.activeModule).toBe("files")
    expect(session.activeResourceId).toBe("doc-incident")
  })

  it("advances simulation time and records ignored deadlines as consequences", () => {
    useSimulationStore.getState().start()

    useSimulationStore.getState().advanceTime(100)

    const world = useSimulationStore.getState().playthrough!.worldState
    expect(world.time).toBe(682)
    expect(world.tasks["task-1"].status).toBe("missed")
    expect(world.calendar["cal-1"].status).toBe("missed")
    expect(world.flags.ignoredSarahCall).toBe(true)
  })

  it("resolves an accepted call and advances through its duration", () => {
    useSimulationStore.getState().start()

    useSimulationStore.getState().respondToCall("task-1", "accept")

    const world = useSimulationStore.getState().playthrough!.worldState
    expect(world.tasks["task-1"].status).toBe("resolved")
    expect(world.calendar["cal-1"].status).toBe("completed")
    expect(world.time).toBe(690)
    expect(world.flags.ignoredSarahCall).toBeUndefined()
  })

  it("joins calendar events while allowing earlier ignored events to become missed", () => {
    useSimulationStore.getState().start()

    useSimulationStore.getState().completeCalendarEvent("cal-2")

    const world = useSimulationStore.getState().playthrough!.worldState
    expect(world.time).toBe(900)
    expect(world.calendar["cal-1"].status).toBe("missed")
    expect(world.calendar["cal-2"].status).toBe("completed")
    expect(world.flags.ignoredSarahCall).toBe(true)
  })

  it("routes free text through validated feasibility before the engine", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes("interpret-action")) {
          return new Response(
            JSON.stringify({
              interpretedAction: { intent: "investigate", actions: ["request_root_cause"], confidence: 0.95 },
              feasibility: { status: "valid", optionId: "investigate-incident" },
              source: "provider",
              mode: "mock",
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          )
        }
        return new Response(JSON.stringify({ narrative: "The incident report confirms a shared root cause.", source: "provider" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      }),
    )
    useSimulationStore.getState().start()

    await expect(useSimulationStore.getState().chooseCustom("Ask Rohan what broke")).resolves.toBe(true)

    const session = useSimulationStore.getState()
    expect(session.playthrough?.decisions[0].optionId).toBe("investigate-incident")
    expect(session.playthrough?.worldState.unlockedInformation).toContain("engineering-incident-report")
    expect(session.aiMode).toBe("mock")
  })

  it("persists character conversation memory with the playthrough", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            message: "The immediate fault was a saturated connection pool; the deeper issue is deferred reliability work.",
            rememberedFacts: ["Aarav asked for the exact outage cause."],
            source: "provider",
            mode: "mock",
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    )
    useSimulationStore.getState().start()

    await expect(useSimulationStore.getState().sendCharacterMessage("rohan", "Tell me exactly what broke.")).resolves.toBe(true)

    const conversation = useSimulationStore.getState().playthrough?.ai.conversations.rohan
    expect(conversation?.messages.slice(-2).map((message) => message.role)).toEqual(["player", "character"])
    expect(conversation?.memory.importantFacts).toContain("Aarav asked for the exact outage cause.")
    expect(useSimulationStore.getState().aiStatus).toBeNull()
  })

  it("shows an engine-aware clarification for an infeasible provider action", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      feasibility: { status: "invalid", clarification: "Choose a concrete direction." },
      mode: "mock",
    }), { status: 200, headers: { "content-type": "application/json" } })))
    useSimulationStore.getState().start()
    await expect(useSimulationStore.getState().chooseCustom("Do what seems best")).resolves.toBe(false)
    expect(useSimulationStore.getState().interpreterFeedback).toContain("concrete")
  })

  it("uses local action and character fallbacks when routes are offline", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline") }))
    useSimulationStore.getState().start()
    await expect(useSimulationStore.getState().chooseCustom("Investigate the root cause")).resolves.toBe(true)
    expect(useSimulationStore.getState().aiMode).toBe("mock")
    useSimulationStore.getState().continueJourney()
    await expect(useSimulationStore.getState().sendCharacterMessage("sarah", "Can we agree terms?")).resolves.toBe(true)
    expect(useSimulationStore.getState().messages.at(-1)?.body).toMatch(/owner|deadline/i)
    expect(useSimulationStore.getState().aiError).toMatch(/grounded local reply/i)
  })

  it("rejects unknown local free text safely when the route is offline", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline") }))
    useSimulationStore.getState().start()
    await expect(useSimulationStore.getState().chooseCustom("Summon a dragon")).resolves.toBe(false)
    expect(useSimulationStore.getState().aiError).toMatch(/safe local interpreter/i)
  })

  it("records an automatic contextual Rohan reaction to the investor decision", () => {
    useSimulationStore.getState().start()
    useSimulationStore.getState().skipToAnchor("investor")
    useSimulationStore.getState().choose("accept-investment")
    const session = useSimulationStore.getState()
    expect(session.messages.at(-1)?.characterId).toBe("rohan")
    expect(session.messages.at(-1)?.unread).toBe(true)
    expect(session.playthrough?.ai.conversations.rohan.unread).toBeGreaterThan(0)
  })

  it("generates and persists a bounded playthrough reflection", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ narrative: "This path prioritized reliability and independence.", mode: "mock" }), { status: 200, headers: { "content-type": "application/json" } })))
    useSimulationStore.getState().start()
    for (const optionId of ["handle-personally", "equity-offer", "reject-investment", "repair-operating-agreement", "stability-first"]) {
      useSimulationStore.getState().choose(optionId)
      useSimulationStore.getState().continueJourney()
    }
    await useSimulationStore.getState().generateReflection()
    expect(useSimulationStore.getState().playthrough?.ai.reflection).toContain("reliability")
  })

  it("does nothing for empty character input or reflection before completion", async () => {
    await expect(useSimulationStore.getState().sendCharacterMessage("rohan", "")).resolves.toBe(false)
    useSimulationStore.getState().start()
    await useSimulationStore.getState().generateReflection()
    expect(useSimulationStore.getState().playthrough?.ai.reflection).toBeUndefined()
  })

  it("starts, advances, and restarts a generated runtime without falling back to Founder at 22", async () => {
    const draft = await generateCreatorDraft(createStorySubmission({ rawStory: DEMO_STORY }))
    const runtime = compileExperienceDraft(draft)
    useSimulationStore.getState().start(runtime)

    expect(useSimulationStore.getState().scenario.id).toBe(draft.id)
    expect(useSimulationStore.getState().experience.title).toBe(draft.title)
    const firstOption = runtime.scenario.events[runtime.scenario.firstEventId].decision!.options[0]
    useSimulationStore.getState().choose(firstOption.id)
    expect(useSimulationStore.getState().playthrough?.turn).toBe(1)

    useSimulationStore.getState().restart()
    expect(useSimulationStore.getState().scenario.id).toBe(draft.id)
    expect(useSimulationStore.getState().playthrough?.turn).toBe(0)
  })
})
