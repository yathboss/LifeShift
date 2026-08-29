"use client"

import { useState } from "react"
import { Bug, FastForward, RotateCcw, SlidersHorizontal, Zap } from "lucide-react"
import { useSimulationStore } from "@/store/simulation-store"

const editablePaths = [
  "company.cash",
  "company.monthlyRevenue",
  "company.monthlyExpenses",
  "company.founderEquity",
  "metrics.customerTrust",
  "metrics.teamMorale",
  "metrics.investorConfidence",
  "metrics.founderStress",
  "metrics.productStability",
  "relationships.rohanTrust",
  "relationships.meeraTrust",
  "hiddenState.technicalDebt",
  "hiddenState.meeraFlightRisk",
  "hiddenState.rohanResentment",
]

export function SimulationDebugPanel() {
  const scenario = useSimulationStore((state) => state.scenario)
  const triggerableEvents = Object.values(scenario.events).filter((event) => !event.decision)
  const playthrough = useSimulationStore((state) => state.playthrough)
  const modifyState = useSimulationStore((state) => state.modifyState)
  const skipToAnchor = useSimulationStore((state) => state.skipToAnchor)
  const triggerEvent = useSimulationStore((state) => state.triggerEvent)
  const advanceTime = useSimulationStore((state) => state.advanceTime)
  const restart = useSimulationStore((state) => state.restart)
  const [path, setPath] = useState(editablePaths[0])
  const [value, setValue] = useState("0")
  const [eventId, setEventId] = useState(triggerableEvents[0]?.id ?? "")
  if (!playthrough) return null

  return (
    <div className="space-y-6 p-5 sm:p-7" data-testid="simulation-debug-panel">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-violet"><Bug className="size-3.5" /> Development only</p><h2 className="mt-2 text-2xl font-semibold">Simulation inspector</h2></div><button type="button" onClick={restart} className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-danger/25 bg-danger/8 px-4 text-sm text-danger-soft"><RotateCcw className="size-4" /> Reset playthrough</button></div>

      <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{[
        ["Anchor", playthrough.currentAnchorId], ["Event", playthrough.currentEventId], ["Turn", playthrough.turn], ["Time", `Day ${playthrough.worldState.day} / ${playthrough.worldState.time}m`], ["Status", playthrough.status],
      ].map(([label, current]) => <div key={label} className="rounded-xl border border-line bg-ink p-3"><dt className="font-mono text-[9px] uppercase tracking-widest text-text-faint">{label}</dt><dd className="mt-2 text-sm font-semibold">{current}</dd></div>)}</dl>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-line bg-ink p-4"><h3 className="flex items-center gap-2 text-sm font-semibold"><FastForward className="size-4 text-accent" /> Skip to anchor</h3><div className="mt-3 grid gap-2">{scenario.anchors.map((anchor) => <button key={anchor.id} type="button" onClick={() => skipToAnchor(anchor.id)} className="min-h-10 cursor-pointer rounded-lg border border-line px-3 text-left text-xs capitalize text-text-muted hover:border-accent/30 hover:text-text">{anchor.order}. {anchor.title}</button>)}</div></section>
        <section className="rounded-2xl border border-line bg-ink p-4"><h3 className="flex items-center gap-2 text-sm font-semibold"><SlidersHorizontal className="size-4 text-amber" /> Modify state</h3><label className="mt-4 block text-[10px] uppercase tracking-wider text-text-faint" htmlFor="debug-state-path">Path</label><select id="debug-state-path" value={path} onChange={(event) => setPath(event.target.value)} className="mt-2 min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-xs text-text">{editablePaths.map((item) => <option key={item}>{item}</option>)}</select><label className="mt-3 block text-[10px] uppercase tracking-wider text-text-faint" htmlFor="debug-state-value">Numeric value</label><input id="debug-state-value" type="number" value={value} onChange={(event) => setValue(event.target.value)} className="mt-2 min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base text-text"/><button type="button" onClick={() => modifyState(path, Number(value))} className="mt-3 min-h-11 w-full cursor-pointer rounded-lg bg-amber px-3 text-xs font-semibold text-ink">Apply value</button></section>
        <section className="rounded-2xl border border-line bg-ink p-4"><h3 className="flex items-center gap-2 text-sm font-semibold"><Zap className="size-4 text-violet" /> Trigger event</h3><label className="mt-4 block text-[10px] uppercase tracking-wider text-text-faint" htmlFor="debug-event">Scenario event</label><select id="debug-event" value={eventId} onChange={(event) => setEventId(event.target.value)} className="mt-2 min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-xs text-text">{triggerableEvents.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select><button type="button" onClick={() => triggerEvent(eventId)} className="mt-3 min-h-11 w-full cursor-pointer rounded-lg bg-violet px-3 text-xs font-semibold text-ink">Queue event</button><div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={() => advanceTime(15)} className="min-h-11 cursor-pointer rounded-lg border border-line text-xs text-text-muted">+15 min</button><button type="button" onClick={() => advanceTime(60)} className="min-h-11 cursor-pointer rounded-lg border border-line text-xs text-text-muted">+60 min</button></div><div className="mt-4 rounded-lg border border-line p-3 text-xs text-text-faint">Queued: {playthrough.eventQueue.length}<br/>Completed: {playthrough.completedEvents.length}<br/>Decisions: {playthrough.decisions.length}<br/>Pending: {playthrough.worldState.pendingConsequences.length}</div></section>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <details className="rounded-2xl border border-line bg-ink p-4" open><summary className="cursor-pointer text-sm font-semibold">Visible world + flags</summary><pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap break-all font-mono text-[10px] leading-5 text-text-muted">{JSON.stringify({ company: playthrough.worldState.company, metrics: playthrough.worldState.metrics, relationships: playthrough.worldState.relationships, flags: playthrough.worldState.flags, unlockedInformation: playthrough.worldState.unlockedInformation }, null, 2)}</pre></details>
        <details className="rounded-2xl border border-danger/20 bg-ink p-4"><summary className="cursor-pointer text-sm font-semibold text-danger-soft">Hidden state + consequences</summary><pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap break-all font-mono text-[10px] leading-5 text-text-muted">{JSON.stringify({ hiddenState: playthrough.worldState.hiddenState, pendingConsequences: playthrough.worldState.pendingConsequences, resolvedConsequences: playthrough.resolvedConsequences }, null, 2)}</pre></details>
        <details className="rounded-2xl border border-line bg-ink p-4 lg:col-span-2"><summary className="cursor-pointer text-sm font-semibold">LifeOS environment</summary><pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap break-all font-mono text-[10px] leading-5 text-text-muted">{JSON.stringify({ time: { day: playthrough.worldState.day, minutesSinceMidnight: playthrough.worldState.time }, notifications: playthrough.worldState.notifications, emails: playthrough.worldState.emails, calendar: playthrough.worldState.calendar, documents: playthrough.worldState.documents, tasks: playthrough.worldState.tasks }, null, 2)}</pre></details>
        <details className="rounded-2xl border border-line bg-ink p-4 lg:col-span-2"><summary className="cursor-pointer text-sm font-semibold">Decision history</summary><pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap break-all font-mono text-[10px] leading-5 text-text-muted">{JSON.stringify(playthrough.decisions, null, 2)}</pre></details>
      </div>
    </div>
  )
}
