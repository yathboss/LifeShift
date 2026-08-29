"use client"

import { ContactRound } from "lucide-react"
import { getLifeApps } from "@/components/player/life-app-registry"
import { cn } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"
import type { PlayerModule } from "@/types/lifeshift"

function useModuleBadges(): Partial<Record<PlayerModule, number>> {
  const playthrough = useSimulationStore((state) => state.playthrough)
  const messages = useSimulationStore((state) => state.messages)
  if (!playthrough) return {}
  return {
    messages: messages.filter((message) => message.unread).length,
    email: Object.values(playthrough.worldState.emails).filter((email) => !email.read).length,
    calls: Object.values(playthrough.worldState.tasks).filter((task) => task.targetModule === "calls" && task.status === "open").length,
  }
}

export function PlayerSidebar() {
  const experience = useSimulationStore((state) => state.experience)
  const moduleNav = getLifeApps(experience.modules)
  const active = useSimulationStore((state) => state.activeModule)
  const setModule = useSimulationStore((state) => state.setModule)
  const badges = useModuleBadges()

  return (
    <aside className="hidden w-[208px] shrink-0 border-r border-line bg-ink-soft/75 p-3 lg:block">
      <nav aria-label="Life modules" className="space-y-1">
        {moduleNav.map(({ id, label, Icon }) => {
          const badge = badges[id]
          return (
          <button
            key={id}
            type="button"
            onClick={() => setModule(id as PlayerModule)}
            aria-current={active === id ? "page" : undefined}
            className={cn(
              "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
              active === id ? "bg-accent/10 text-accent" : "text-text-muted hover:bg-surface hover:text-text",
            )}
          >
            <Icon className="size-4.5" strokeWidth={1.7} aria-hidden="true" />
            <span>{label}</span>
            {Boolean(badge) && <span className="ml-auto rounded-full bg-danger/15 px-2 py-0.5 font-mono text-[10px] text-danger-soft" aria-label={`${badge} unread`}>{badge}</span>}
          </button>
          )
        })}
      </nav>
      <div className="mt-8 rounded-2xl border border-line bg-surface/70 p-4">
        <p className="font-mono text-[10px] uppercase tracking-widest text-text-faint">Role</p>
        <p className="mt-2 text-sm font-medium">{experience.protagonist.role}</p>
        <p className="mt-1 text-xs text-text-faint">{experience.protagonist.name} · age {experience.protagonist.age}</p>
      </div>
    </aside>
  )
}

export function MobilePlayerNav({ onMore }: { onMore: () => void }) {
  const experience = useSimulationStore((state) => state.experience)
  const moduleNav = getLifeApps(experience.modules)
  const active = useSimulationStore((state) => state.activeModule)
  const setModule = useSimulationStore((state) => state.setModule)
  const badges = useModuleBadges()
  const primary = moduleNav.slice(0, 4)

  return (
    <nav aria-label="Mobile life modules" className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-line bg-ink/95 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden">
      {primary.map(({ id, label, Icon }) => {
        const badge = badges[id]
        return (
        <button key={id} type="button" onClick={() => setModule(id as PlayerModule)} aria-current={active === id ? "page" : undefined} className={cn("relative flex min-h-12 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl text-[10px] transition", active === id ? "bg-accent/9 text-accent" : "text-text-faint")}> 
          <Icon className="size-4.5" strokeWidth={1.7} /><span>{label}</span>{Boolean(badge) && <span className="absolute right-[22%] top-1 size-1.5 rounded-full bg-danger" aria-label={`${badge} unread`} />}
        </button>
        )
      })}
      <button type="button" onClick={onMore} className="flex min-h-12 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl text-[10px] text-text-faint"><ContactRound className="size-4.5" /><span>More</span></button>
    </nav>
  )
}
