"use client"

import { CalendarClock, Video } from "lucide-react"
import { useSimulationStore } from "@/store/simulation-store"
import { formatTime } from "@/lib/utils"

export function CalendarPanel() {
  const playthrough = useSimulationStore((state) => state.playthrough)
  const completeCalendarEvent = useSimulationStore((state) => state.completeCalendarEvent)
  if (!playthrough) return null

  const calendar = Object.values(playthrough.worldState.calendar).sort((a, b) => a.startTime - b.startTime)
  const currentDay = playthrough.worldState.day

  return (
    <section aria-labelledby="calendar-heading" className="space-y-5">
      <div>
        <p className="eyebrow">Schedule</p>
        <h2 id="calendar-heading" className="mt-2 text-3xl font-semibold tracking-tight">Your time belongs to everyone else.</h2>
      </div>
      <div className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-line p-5">
          <div className="flex items-center gap-2">
            <CalendarClock className="size-4 text-accent" />
            <h3 className="text-sm font-semibold">Calendar</h3>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-text-faint">Bengaluru · IST</span>
        </div>
        <ol className="divide-y divide-line">
          {calendar.length === 0 ? (
            <li className="p-8 text-center text-sm text-text-muted">Your calendar is currently clear.</li>
          ) : (
            calendar.map((event) => (
              <li key={event.id} className="grid gap-4 p-5 sm:grid-cols-[110px_1fr_auto] sm:items-center">
                <div>
                  <p className="text-xs font-semibold text-accent">Day {currentDay}</p>
                  <p className="mt-1 font-mono text-[10px] text-text-faint">{formatTime(event.startTime)}</p>
                  <p className="mt-0.5 font-mono text-[9px] text-text-muted">{event.durationMinutes} min</p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-sm font-medium text-text">{event.title}</p>
                </div>
                {event.status === "scheduled" ? <button type="button" onClick={() => completeCalendarEvent(event.id)} className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-xl border border-accent/30 bg-accent/8 px-4 text-xs font-semibold text-accent transition hover:bg-accent/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"><Video className="size-4" /> Join</button> : <span className="w-fit rounded-full border border-line bg-surface px-3 py-1 text-[10px] capitalize text-text-faint">{event.status}</span>}
              </li>
            ))
          )}
        </ol>
      </div>
    </section>
  )
}
