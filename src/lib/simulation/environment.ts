import { normalizeWorldState } from "@/lib/simulation/effects"
import type { LifeNotification, NotificationPriority, NotificationType } from "@/types/environment"
import type { PlayerModule } from "@/types/lifeshift"
import type { ScenarioEvent, WorldState } from "@/types/simulation"

const eventModules: Record<ScenarioEvent["type"], PlayerModule> = {
  message: "messages",
  email: "email",
  notification: "home",
  meeting: "calendar",
  decision: "home",
  system: "home",
}

const notificationTypes: Record<ScenarioEvent["type"], NotificationType> = {
  message: "message",
  email: "email",
  notification: "system",
  meeting: "calendar",
  decision: "system",
  system: "system",
}

function priorityFor(event: ScenarioEvent): NotificationPriority {
  if ((event.priority ?? 0) >= 90) return "critical"
  if ((event.priority ?? 0) >= 70) return "high"
  return "normal"
}

function missedNotification(state: WorldState, taskId: string): LifeNotification {
  const task = state.tasks[taskId]
  return {
    id: `missed-${taskId}`,
    type: "urgent",
    title: `Missed: ${task.title}`,
    description: task.description ?? "A time-sensitive item passed without a response.",
    timestamp: state.time,
    priority: "critical",
    read: false,
    target: { module: task.targetModule, resourceId: task.id },
  }
}

export function advanceEnvironmentTime(input: WorldState, minutes: number): WorldState {
  const elapsed = Number.isFinite(minutes) ? Math.max(0, Math.floor(minutes)) : 0
  if (elapsed === 0) return normalizeWorldState(input)

  const previousDay = input.day
  const previousTime = input.time
  const state = normalizeWorldState({ ...structuredClone(input), time: input.time + elapsed })
  const crossed = (deadline: number) =>
    state.day > previousDay || (deadline > previousTime && deadline <= state.time)

  for (const event of Object.values(state.calendar)) {
    if (event.status === "scheduled" && crossed(event.startTime)) event.status = "missed"
  }

  for (const task of Object.values(state.tasks)) {
    if (task.status !== "open" || task.deadline === undefined || !crossed(task.deadline)) continue
    task.status = "missed"
    if (task.missedFlag) state.flags[task.missedFlag] = true
    state.notifications[`missed-${task.id}`] = missedNotification(state, task.id)
  }

  return state
}

export function respondToEnvironmentCall(
  input: WorldState,
  taskId: string,
  response: "accept" | "decline",
): WorldState {
  const state = structuredClone(input)
  const task = state.tasks[taskId]
  if (!task || task.targetModule !== "calls" || task.status !== "open") return state

  const calendarEvent = task.relatedCalendarEventId ? state.calendar[task.relatedCalendarEventId] : undefined
  if (response === "decline") {
    task.status = "missed"
    if (calendarEvent?.status === "scheduled") calendarEvent.status = "missed"
    if (task.missedFlag) state.flags[task.missedFlag] = true
    state.notifications[`missed-${task.id}`] = missedNotification(state, task.id)
    return state
  }

  task.status = "resolved"
  if (calendarEvent) calendarEvent.status = "completed"
  const startTime = Math.max(state.time, task.deadline ?? state.time)
  return advanceEnvironmentTime(state, startTime - state.time + (calendarEvent?.durationMinutes ?? 30))
}

export function completeEnvironmentCalendarEvent(input: WorldState, eventId: string): WorldState {
  const state = structuredClone(input)
  const event = state.calendar[eventId]
  if (!event || event.status !== "scheduled") return state
  event.status = "completed"
  for (const task of Object.values(state.tasks)) {
    if (task.relatedCalendarEventId === eventId && task.status === "open") task.status = "resolved"
  }
  const startTime = Math.max(state.time, event.startTime)
  return advanceEnvironmentTime(state, startTime - state.time + event.durationMinutes)
}

export function processEnvironmentEvents(input: WorldState, events: ScenarioEvent[]): WorldState {
  const state = structuredClone(input)
  for (const event of events) {
    const id = `event-${event.id}`
    if (state.notifications[id]) continue
    state.notifications[id] = {
      id,
      type: notificationTypes[event.type],
      title: event.title,
      description: event.description,
      timestamp: state.time,
      priority: priorityFor(event),
      read: false,
      target: { module: eventModules[event.type], resourceId: event.id },
    }
  }
  return state
}
