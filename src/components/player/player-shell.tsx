"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import * as Dialog from "@radix-ui/react-dialog"
import { ArrowLeft, BarChart3, Bell, Bug, ChevronRight, X } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { DecisionPanel } from "@/components/player/decision-panel"
import { SimulationDebugPanel } from "@/components/player/debug/simulation-debug-panel"
import { getLifeApps, lifeAppRegistry } from "@/components/player/life-app-registry"
import { MobilePlayerNav, PlayerSidebar } from "@/components/player/player-sidebar"
import { WorldStatePanel } from "@/components/player/world-state-panel"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { founderExperience } from "@/data/experiences/founder-at-22"
import { formatTime } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"
import type { Experience, PlayerModule } from "@/types/lifeshift"
import type { SimulationScenario } from "@/types/simulation"

export function PlayerShell({ runtime = { scenario: founderScenario, experience: founderExperience }, studioHref, resultsHref = "/results/founder-at-22" }: { runtime?: { scenario: SimulationScenario; experience: Experience }; studioHref?: string; resultsHref?: string }) {
  const router = useRouter()
  const [moreOpen, setMoreOpen] = useState(false)
  const [stateOpen, setStateOpen] = useState(false)
  const [debugOpen, setDebugOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const initialSessionChecked = useRef(false)
  const playthrough = useSimulationStore((state) => state.playthrough)
  const scenario = useSimulationStore((state) => state.scenario)
  const experience = useSimulationStore((state) => state.experience)
  const start = useSimulationStore((state) => state.start)
  const activeModule = useSimulationStore((state) => state.activeModule)
  const setModule = useSimulationStore((state) => state.setModule)
  const openNotification = useSimulationStore((state) => state.openNotification)
  const ActivePanel = lifeAppRegistry[activeModule].Component
  const moduleNav = getLifeApps(experience.modules)
  const anchorIndex = Math.max(0, scenario.anchors.findIndex((anchor) => anchor.id === playthrough?.currentAnchorId))
  const currentAnchor = scenario.anchors[anchorIndex]
  const isDevelopment = process.env.NODE_ENV === "development"

  useEffect(() => {
    if (!playthrough || playthrough.experienceId !== runtime.scenario.id) {
      start(runtime)
      return
    }
    if (!initialSessionChecked.current) {
      initialSessionChecked.current = true
      if (playthrough.status === "completed") router.replace(resultsHref)
    }
  }, [playthrough, resultsHref, router, runtime, start])

  const notifications = playthrough ? Object.values(playthrough.worldState.notifications).sort((a, b) => b.timestamp - a.timestamp) : []
  const unreadNotifs = notifications.filter((notification) => !notification.read)

  return (
    <main id="main-content" data-page-role={studioHref ? "creator-preview-simulation" : "interactive-simulation"} className="flex min-h-dvh flex-col bg-ink">
      {/* Global Notifications Toast System */}
      <div aria-live="polite" aria-label="New notifications" className="fixed right-4 top-20 z-50 flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-2">
        {unreadNotifs.slice(0, 3).map(notif => (
          <button key={notif.id} type="button" className="flex min-h-11 cursor-pointer flex-col gap-1 rounded-lg border border-line bg-surface/95 p-4 text-left shadow-lg backdrop-blur transition hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus" onClick={() => openNotification(notif.id)}>
            <div className="flex items-center gap-2">
              <Bell className="size-4 text-accent animate-pulse" />
              <span className="text-xs font-bold text-text uppercase tracking-widest">{notif.priority} Priority</span>
            </div>
            <p className="text-sm font-semibold text-text mt-1">{notif.title}</p>
            <p className="text-xs text-text-muted line-clamp-2">{notif.description}</p>
          </button>
        ))}
      </div>

      <header className="z-30 flex h-16 shrink-0 items-center border-b border-line bg-ink/95 px-3 backdrop-blur sm:px-5">
        {studioHref ? <Link href={studioHref} className="mr-1 grid size-11 place-items-center rounded-xl text-text-muted hover:bg-surface hover:text-text" aria-label="Back to Studio"><ArrowLeft className="size-4" /></Link> : null}<Logo compact className="mr-3" />
        <div className="hidden h-6 w-px bg-line sm:block" />
        <div className="ml-3 hidden sm:block"><p className="font-mono text-[9px] uppercase tracking-widest text-text-faint">Day {playthrough?.worldState.day ?? experience.protagonist.day} · Turn {playthrough?.turn ?? 0}</p><p className="max-w-52 truncate text-xs font-medium">{experience.title}</p></div>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden font-mono text-[10px] text-text-faint md:inline">{formatTime(playthrough?.worldState.time ?? 582)} · {experience.protagonist.location.toUpperCase()}</span>
          <button type="button" onClick={() => setNotificationsOpen(true)} className="relative grid size-11 cursor-pointer place-items-center rounded-xl border border-line bg-surface text-text-muted transition hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus" aria-label={`Notifications${unreadNotifs.length ? `, ${unreadNotifs.length} unread` : ""}`}><Bell className="size-4" />{unreadNotifs.length > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-danger px-1 font-mono text-[9px] leading-5 text-white">{unreadNotifs.length}</span>}</button>
          {isDevelopment && <button type="button" onClick={() => setDebugOpen(true)} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-violet/25 bg-violet/7 px-3 text-xs text-violet"><Bug className="size-4" /> <span className="hidden sm:inline">Debug</span></button>}
          <button type="button" onClick={() => setStateOpen(true)} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-3 text-xs text-text-muted xl:hidden"><BarChart3 className="size-4 text-accent" /> State</button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 pb-18 lg:pb-0">
        <PlayerSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-line bg-ink-soft/45 px-4 py-3 sm:px-6"><div className="flex items-center gap-2 text-xs text-text-faint"><span>Anchor {anchorIndex + 1} of {scenario.anchors.length}</span><ChevronRight className="size-3" /><span className="text-text-muted">{currentAnchor?.title}</span></div><div className="flex gap-1" aria-label={`Anchor ${anchorIndex + 1} of ${scenario.anchors.length}`}>{scenario.anchors.map((anchor, index) => <span key={anchor.id} className={`h-1 w-5 rounded-full ${index <= anchorIndex ? "bg-accent" : "bg-line"}`} />)}</div></div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6"><div className="mx-auto max-w-6xl"><ActivePanel /></div></div>
          <DecisionPanel />
        </div>
        <aside className="hidden w-[270px] shrink-0 border-l border-line bg-ink-soft/70 xl:block"><WorldStatePanel /></aside>
      </div>
      <MobilePlayerNav onMore={() => setMoreOpen(true)} />

      <Dialog.Root open={stateOpen} onOpenChange={setStateOpen}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" /><Dialog.Content className="fixed inset-y-0 right-0 z-[60] w-[min(90vw,380px)] overflow-y-auto border-l border-line bg-ink-soft shadow-2xl focus:outline-none"><Dialog.Title className="sr-only">Current world state</Dialog.Title><Dialog.Close className="absolute right-3 top-3 grid size-11 cursor-pointer place-items-center rounded-xl text-text-muted hover:bg-surface" aria-label="Close world state"><X className="size-4" /></Dialog.Close><WorldStatePanel compact /></Dialog.Content></Dialog.Portal></Dialog.Root>
      <Dialog.Root open={notificationsOpen} onOpenChange={setNotificationsOpen}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" /><Dialog.Content className="fixed inset-y-0 right-0 z-[60] w-[min(92vw,420px)] overflow-y-auto border-l border-line bg-ink-soft p-5 shadow-2xl focus:outline-none"><div className="flex items-center justify-between"><div><Dialog.Title className="text-xl font-semibold">Notifications</Dialog.Title><Dialog.Description className="mt-1 text-xs text-text-faint">Signals generated by the simulated world.</Dialog.Description></div><Dialog.Close className="grid size-11 cursor-pointer place-items-center rounded-xl text-text-muted hover:bg-surface" aria-label="Close notifications"><X className="size-4" /></Dialog.Close></div><div className="mt-5 space-y-2">{notifications.length === 0 ? <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-text-muted">No notifications yet.</p> : notifications.map((notification) => <button key={notification.id} type="button" onClick={() => { openNotification(notification.id); setNotificationsOpen(false) }} className={`w-full cursor-pointer rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${notification.read ? "border-line bg-surface/50 text-text-muted" : "border-accent/30 bg-accent/6 text-text"}`}><span className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">{notification.title}</span><span className="font-mono text-[9px] uppercase tracking-widest">{notification.read ? "Read" : notification.priority}</span></span><span className="mt-2 block text-xs leading-5 text-text-muted">{notification.description}</span></button>)}</div></Dialog.Content></Dialog.Portal></Dialog.Root>
      <Dialog.Root open={moreOpen} onOpenChange={setMoreOpen}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" /><Dialog.Content className="fixed inset-x-0 bottom-0 z-[60] rounded-t-3xl border border-line bg-ink-soft p-5 pb-[max(24px,env(safe-area-inset-bottom))] shadow-2xl focus:outline-none"><div className="flex items-center justify-between"><Dialog.Title className="text-lg font-semibold">More modules</Dialog.Title><Dialog.Close className="grid size-11 cursor-pointer place-items-center rounded-xl text-text-muted" aria-label="Close menu"><X className="size-4" /></Dialog.Close></div><div className="mt-3 grid gap-2">{moduleNav.slice(4).map(({ id, label, Icon }) => <button key={id} type="button" onClick={() => { setModule(id as PlayerModule); setMoreOpen(false) }} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface px-4 text-sm text-text-muted"><Icon className="size-4 text-accent" />{label}</button>)}</div></Dialog.Content></Dialog.Portal></Dialog.Root>
      {isDevelopment && <Dialog.Root open={debugOpen} onOpenChange={setDebugOpen}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm" /><Dialog.Content className="fixed inset-3 z-[80] overflow-y-auto rounded-3xl border border-violet/25 bg-ink-soft shadow-2xl focus:outline-none sm:inset-8"><Dialog.Title className="sr-only">Simulation debug panel</Dialog.Title><Dialog.Close className="fixed right-6 top-6 z-[90] grid size-11 cursor-pointer place-items-center rounded-xl border border-line bg-surface text-text-muted sm:right-11 sm:top-11" aria-label="Close simulation debug panel"><X className="size-4" /></Dialog.Close><SimulationDebugPanel /></Dialog.Content></Dialog.Portal></Dialog.Root>}
    </main>
  )
}
