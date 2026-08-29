"use client"

import { Activity, Banknote, BriefcaseBusiness, Gauge, HeartHandshake, TrendingUp, UsersRound } from "lucide-react"
import { formatCurrency } from "@/lib/simulation/engine"
import { getRelationshipStatus, getRunway } from "@/lib/simulation/selectors"
import { useSimulationStore } from "@/store/simulation-store"

export function WorldStatePanel({ compact = false }: { compact?: boolean }) {
  const state = useSimulationStore((store) => store.playthrough?.worldState)
  const changes = useSimulationStore((store) => store.lastVisibleChanges)
  if (!state) return null
  const deltaFor = (path: string) => changes.find((effect) => effect.type === "increment" && effect.path === path)
  const metrics = [
    { label: "Cash", value: formatCurrency(state.company.cash), path: "company.cash", Icon: Banknote },
    { label: "Runway", value: `${getRunway(state).toFixed(1)} months`, path: "", Icon: Gauge },
    { label: "Revenue", value: `${formatCurrency(state.company.monthlyRevenue)} / mo`, path: "company.monthlyRevenue", Icon: TrendingUp },
    { label: "Team", value: `${state.company.teamSize} people`, path: "company.teamSize", Icon: UsersRound },
    { label: "Customers", value: String(state.company.customers), path: "company.customers", Icon: BriefcaseBusiness },
  ]
  const signals = [
    { label: "Customer trust", value: state.metrics.customerTrust, path: "metrics.customerTrust", tone: "bg-accent" },
    { label: "Team morale", value: state.metrics.teamMorale, path: "metrics.teamMorale", tone: "bg-success" },
    { label: "Founder stress", value: state.metrics.founderStress, path: "metrics.founderStress", tone: "bg-danger" },
    { label: "Product stability", value: state.metrics.productStability, path: "metrics.productStability", tone: "bg-violet" },
    { label: "Investor confidence", value: state.metrics.investorConfidence, path: "metrics.investorConfidence", tone: "bg-amber" },
  ]
  const indirectSignal = state.hiddenState.rohanResentment >= 55
    ? "Rohan has been unusually quiet in product meetings."
    : state.hiddenState.meeraFlightRisk >= 60
      ? "Meera is documenting systems more thoroughly than usual."
      : state.hiddenState.technicalDebt >= 70
        ? "On-call incidents are arriving closer together."
        : "Not every pressure appears as a metric. Watch how people behave."

  return (
    <div className={compact ? "p-4" : "h-full overflow-y-auto p-4"}>
      <div className="flex items-center justify-between"><div><p className="eyebrow">World state</p><h2 className="mt-1 text-sm font-semibold">Company pulse</h2></div><Activity className="size-4 text-accent" aria-hidden="true" /></div>
      <dl className="mt-5 grid gap-2">{metrics.map(({ label, value, path, Icon }) => { const delta = path ? deltaFor(path) : undefined; return <div key={label} className="flex items-center justify-between rounded-xl border border-line bg-ink-soft/70 p-3"><dt className="flex items-center gap-2 text-xs text-text-faint"><Icon className="size-3.5" /> {label}</dt><dd className="metric-number flex items-center gap-2 text-xs font-semibold text-text"><span className="transition-colors duration-300">{value}</span>{delta?.type === "increment" && <span className={`animate-rise font-mono text-[9px] ${delta.value >= 0 ? "text-accent" : "text-amber"}`}>{delta.value >= 0 ? "+" : ""}{delta.value}</span>}</dd></div> })}</dl>
      <div className="my-5 h-px bg-line" />
      <div className="space-y-4">{signals.map(({ label, value, path, tone }) => { const delta = deltaFor(path); return <div key={label}><div className="mb-2 flex items-center justify-between gap-3 text-xs"><span className="text-text-muted">{label}</span><span className="metric-number flex items-center gap-1 font-mono text-text">{Math.round(value)}%{delta?.type === "increment" && <small className={delta.value >= 0 ? "text-accent" : "text-amber"}>{delta.value >= 0 ? "+" : ""}{delta.value}</small>}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-line" role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><div className={`h-full rounded-full ${tone} transition-[width] duration-300 motion-reduce:transition-none`} style={{ width: `${value}%` }} /></div></div> })}</div>
      <div className="mt-6 rounded-xl border border-line bg-surface p-3"><p className="font-mono text-[9px] uppercase tracking-widest text-text-faint">Founder relationship</p><p className="mt-2 text-sm font-semibold text-text">{getRelationshipStatus(state.relationships.rohanTrust)}</p></div>
      <div className="mt-3 flex items-start gap-3 rounded-xl border border-line bg-surface p-3 text-xs leading-5 text-text-faint"><HeartHandshake className="mt-0.5 size-3.5 shrink-0 text-violet" />{indirectSignal}</div>
    </div>
  )
}

