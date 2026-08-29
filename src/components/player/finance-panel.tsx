"use client"

import { CircleDollarSign, Clock3, TrendingDown, TrendingUp, WalletCards } from "lucide-react"
import { getFinancePresentation } from "@/lib/simulation/selectors"
import { useSimulationStore } from "@/store/simulation-store"

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })

export function FinancePanel() {
  const playthrough = useSimulationStore((state) => state.playthrough)
  if (!playthrough) return null

  const finance = getFinancePresentation(playthrough.worldState)
  const history = playthrough.decisions
    .map((decision) => ({
      id: decision.id,
      label: decision.optionLabel,
      cashDelta: decision.stateAfter.company.cash - decision.stateBefore.company.cash,
      expenseDelta: decision.stateAfter.company.monthlyExpenses - decision.stateBefore.company.monthlyExpenses,
    }))
    .filter((entry) => entry.cashDelta !== 0 || entry.expenseDelta !== 0)
    .slice(-4)

  return (
    <section aria-labelledby="finance-heading" className="space-y-5">
      <div>
        <p className="eyebrow">Financial Health</p>
        <h2 id="finance-heading" className="mt-2 text-3xl font-semibold tracking-tight">The clock is ticking.</h2>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="grid size-10 place-items-center rounded-xl bg-surface-raised text-text-muted"><CircleDollarSign className="size-4" /></span>
          </div>
          <p className="mt-5 text-sm font-semibold text-text">Cash</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{inr.format(finance.cash)}</p>
          <p className="mt-1 text-xs text-text-faint">Available company balance</p>
        </div>
        <div className="panel overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="grid size-10 place-items-center rounded-xl bg-surface-raised text-text-muted"><TrendingDown className="size-4" /></span>
          </div>
          <p className="mt-5 text-sm font-semibold text-text">Monthly Revenue</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-success">{inr.format(finance.monthlyRevenue)}</p>
          <p className="mt-1 text-xs text-text-faint">Recurring revenue</p>
        </div>
        <div className="panel overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="grid size-10 place-items-center rounded-xl bg-surface-raised text-text-muted"><WalletCards className="size-4" /></span>
          </div>
          <p className="mt-5 text-sm font-semibold text-text">Monthly Expenses</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{inr.format(finance.monthlyExpenses)}</p>
          <p className="mt-1 text-xs text-text-faint">Net burn {inr.format(finance.netBurn)}</p>
        </div>
        <div className="panel overflow-hidden p-5">
          <span className="grid size-10 place-items-center rounded-xl bg-surface-raised text-text-muted"><Clock3 className="size-4" /></span>
          <p className="mt-5 text-sm font-semibold text-text">Estimated Runway</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{finance.runwayMonths >= 99 ? "Profitable" : `${finance.runwayMonths.toFixed(1)} months`}</p>
          <p className="mt-1 text-xs text-text-faint">{finance.runwayStatus}</p>
        </div>
      </div>
      <div className="panel overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line p-5"><TrendingUp className="size-4 text-accent" /><h3 className="text-sm font-semibold">Financial history</h3></div>
        {history.length === 0 ? <p className="p-6 text-sm text-text-muted">Financial changes will appear here as decisions affect the company.</p> : <ol className="divide-y divide-line">{history.map((entry) => <li key={entry.id} className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between"><span className="text-sm text-text">{entry.label}</span><span className="font-mono text-xs tabular-nums text-text-muted">{entry.cashDelta !== 0 ? `Cash ${entry.cashDelta > 0 ? "+" : ""}${inr.format(entry.cashDelta)}` : `Expenses ${entry.expenseDelta > 0 ? "+" : ""}${inr.format(entry.expenseDelta)}/mo`}</span></li>)}</ol>}
      </div>
    </section>
  )
}
