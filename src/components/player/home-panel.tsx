"use client"

import { Clock, AlertCircle, Calendar as CalendarIcon, Briefcase, Activity, CheckCircle2, Mail, MessagesSquare } from "lucide-react"
import { useSimulationStore } from "@/store/simulation-store"
import { formatTime } from "@/lib/utils"
import { isPlayerModule } from "@/types/lifeshift"

export function HomePanel() {
  const playthrough = useSimulationStore((state) => state.playthrough)
  const setModule = useSimulationStore((state) => state.setModule)
  if (!playthrough) return null

  const state = playthrough.worldState
  const { cash, monthlyRevenue, monthlyExpenses } = state.company
  const burn = monthlyExpenses - monthlyRevenue
  const runway = burn > 0 ? (cash / burn).toFixed(1) : "∞"

  // Derive active tasks
  const openTasks = Object.values(state.tasks).filter(t => t.status === "open")
  const upcomingEvents = Object.values(state.calendar)
    .filter(e => e.startTime >= state.time && e.status === "scheduled")
    .sort((a, b) => a.startTime - b.startTime)
    
  const nextEvent = upcomingEvents[0]
  
  // Format Right Now
  let rightNowTitle = "All clear for now."
  let rightNowTime = ""
  if (nextEvent) {
    const diff = nextEvent.startTime - state.time
    const hrs = Math.floor(diff / 60)
    const mins = diff % 60
    const timeStr = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`
    rightNowTitle = `${nextEvent.title}`
    rightNowTime = `in ${timeStr}`
  } else if (openTasks.length > 0) {
    rightNowTitle = openTasks[0].title
    rightNowTime = "Needs Attention"
  }

  // Derive recent activity from notifications (most recent first)
  const recentActivity = Object.values(state.notifications)
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 4)

  return (
    <div className="space-y-6">
      {/* Right Now */}
      <section className="rounded-2xl border border-line bg-surface/50 p-6">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-text-faint">
          <Clock className="size-4" /> Right Now
        </h2>
        <div className="mt-4 flex items-baseline gap-3">
          <p className="text-2xl font-semibold text-text">{rightNowTitle}</p>
          <span className="text-sm font-medium text-amber">{rightNowTime}</span>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Needs Your Attention */}
        <section className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-text-faint">
            <AlertCircle className="size-4" /> Needs Your Attention
          </h2>
          {openTasks.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-2xl border border-line border-dashed bg-transparent p-6 text-sm text-text-muted">
              <CheckCircle2 className="mr-2 size-4 text-success" /> All caught up.
            </div>
          ) : (
            <div className="grid gap-2">
              {openTasks.map(task => (
                <button
                  key={task.id}
                  onClick={() => { if (isPlayerModule(task.targetModule)) setModule(task.targetModule) }}
                  className="flex cursor-pointer flex-col items-start gap-1 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-accent/40 hover:bg-surface/80"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-sm font-medium text-text">{task.title}</span>
                    {task.priority === "urgent" && <span className="size-2 rounded-full bg-danger animate-pulse" />}
                  </div>
                  {task.description && <span className="text-xs text-text-muted">{task.description}</span>}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Today&apos;s Schedule */}
        <section className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-text-faint">
            <CalendarIcon className="size-4" /> Today&apos;s Schedule
          </h2>
          <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface">
            {upcomingEvents.length === 0 ? (
              <div className="flex flex-1 items-center justify-center p-6 text-sm text-text-muted">
                No more meetings today.
              </div>
            ) : (
              <div className="divide-y divide-line">
                {upcomingEvents.map(event => (
                  <div key={event.id} className="flex items-center justify-between p-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-text">{event.title}</span>
                      <span className="text-xs text-text-muted">{event.durationMinutes} min</span>
                    </div>
                    <span className="font-mono text-xs text-text-muted">{formatTime(event.startTime)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Company Snapshot */}
        <section className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-text-faint">
            <Briefcase className="size-4" /> Company Snapshot
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-line bg-surface p-4">
              <span className="block text-[10px] uppercase tracking-wider text-text-faint">Cash</span>
              <span className="mt-1 block text-lg font-medium text-text">₹{(cash / 100000).toFixed(1)}L</span>
            </div>
            <div className="rounded-xl border border-line bg-surface p-4">
              <span className="block text-[10px] uppercase tracking-wider text-text-faint">Revenue</span>
              <span className="mt-1 block text-lg font-medium text-text">₹{(monthlyRevenue / 100000).toFixed(1)}L / mo</span>
            </div>
            <div className="col-span-2 rounded-xl border border-line bg-surface p-4">
              <div className="flex justify-between items-center">
                <span className="block text-[10px] uppercase tracking-wider text-text-faint">Est. Runway</span>
                <span className="mt-1 block text-lg font-medium text-text">{runway} months</span>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Activity */}
        <section className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-text-faint">
            <Activity className="size-4" /> Recent Activity
          </h2>
          <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface">
            {recentActivity.length === 0 ? (
              <div className="flex flex-1 items-center justify-center p-6 text-sm text-text-muted">
                No recent activity.
              </div>
            ) : (
              <div className="divide-y divide-line">
                {recentActivity.map(notif => (
                  <div key={notif.id} className="flex items-start gap-3 p-4">
                    <span className="mt-0.5 shrink-0 text-accent">
                      {notif.type === "email" ? <Mail className="size-4" /> :
                       notif.type === "urgent" ? <AlertCircle className="size-4 text-danger" /> :
                       <MessagesSquare className="size-4" />}
                    </span>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-text">{notif.title}</span>
                      <span className="text-xs text-text-muted">{notif.description}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
