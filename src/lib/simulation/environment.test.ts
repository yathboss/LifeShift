import { describe, expect, it } from "vitest"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import {
  advanceEnvironmentTime,
  completeEnvironmentCalendarEvent,
  processEnvironmentEvents,
  respondToEnvironmentCall,
} from "@/lib/simulation/environment"
import type { ScenarioEvent } from "@/types/simulation"

function world() {
  return structuredClone(founderScenario.initialState)
}

describe("LifeOS environment adapter", () => {
  it("normalizes no-op and invalid time advances", () => {
    const state = world()
    state.time = Number.NaN
    expect(advanceEnvironmentTime(state, Number.NaN).time).toBe(0)
    expect(advanceEnvironmentTime(world(), -10).time).toBe(582)
  })

  it("rolls days and misses every unresolved item from the previous day", () => {
    const next = advanceEnvironmentTime(world(), 1_000)
    expect(next.day).toBe(144)
    expect(Object.values(next.calendar).every((event) => event.status === "missed")).toBe(true)
    expect(next.tasks["task-1"].status).toBe("missed")
    expect(next.notifications["missed-task-1"].priority).toBe("critical")
  })

  it("declines a call and ignores invalid or already-resolved responses safely", () => {
    const declined = respondToEnvironmentCall(world(), "task-1", "decline")
    expect(declined.tasks["task-1"].status).toBe("missed")
    expect(declined.calendar["cal-1"].status).toBe("missed")
    expect(declined.flags.ignoredSarahCall).toBe(true)
    expect(respondToEnvironmentCall(declined, "task-1", "accept")).toEqual(declined)
    expect(respondToEnvironmentCall(world(), "missing", "accept")).toEqual(world())
  })

  it("accepts calls without linked calendar metadata using the default duration", () => {
    const state = world()
    state.tasks["task-1"].relatedCalendarEventId = undefined
    const accepted = respondToEnvironmentCall(state, "task-1", "accept")
    expect(accepted.time).toBe(690)
    expect(accepted.tasks["task-1"].status).toBe("resolved")
  })

  it("completes valid calendar events and ignores missing or finished ones", () => {
    const completed = completeEnvironmentCalendarEvent(world(), "cal-3")
    expect(completed.time).toBe(1_005)
    expect(completed.calendar["cal-3"].status).toBe("completed")
    expect(completed.calendar["cal-1"].status).toBe("missed")
    expect(completeEnvironmentCalendarEvent(completed, "cal-3")).toEqual(completed)
    expect(completeEnvironmentCalendarEvent(world(), "missing")).toEqual(world())
  })

  it("materializes scenario events as typed notifications without duplicates", () => {
    const events: ScenarioEvent[] = [
      { id: "message-signal", anchorId: "customer", title: "Message", description: "New message", type: "message", priority: 95 },
      { id: "email-signal", anchorId: "customer", title: "Email", description: "New email", type: "email", priority: 75 },
      { id: "meeting-signal", anchorId: "customer", title: "Meeting", description: "New meeting", type: "meeting" },
      { id: "decision-signal", anchorId: "customer", title: "Decision", description: "New decision", type: "decision" },
      { id: "system-signal", anchorId: "customer", title: "System", description: "System signal", type: "system" },
    ]
    const first = processEnvironmentEvents(world(), events)
    const second = processEnvironmentEvents(first, events)
    expect(first.notifications["event-message-signal"]).toMatchObject({ type: "message", priority: "critical", target: { module: "messages" } })
    expect(first.notifications["event-email-signal"]).toMatchObject({ type: "email", priority: "high", target: { module: "email" } })
    expect(first.notifications["event-meeting-signal"]).toMatchObject({ type: "calendar", priority: "normal", target: { module: "calendar" } })
    expect(first.notifications["event-decision-signal"].target?.module).toBe("home")
    expect(first.notifications["event-system-signal"].type).toBe("system")
    expect(Object.keys(second.notifications)).toHaveLength(Object.keys(first.notifications).length)
  })
})
