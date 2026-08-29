"use client"

import { ContactRound, ShieldCheck, ActivitySquare } from "lucide-react"
import { getCustomerPresentation } from "@/lib/simulation/selectors"
import { useSimulationStore } from "@/store/simulation-store"

export function CustomersPanel() {
  const playthrough = useSimulationStore((state) => state.playthrough)
  const experience = useSimulationStore((state) => state.experience)
  if (!playthrough) return null

  const customer = getCustomerPresentation(playthrough.worldState)
  const novaRetail = experience.customers.find((account) => account.name === customer.accountName)

  return (
    <section aria-labelledby="customers-heading" className="space-y-5">
      <div>
        <p className="eyebrow">Customers</p>
        <h2 id="customers-heading" className="mt-2 text-3xl font-semibold tracking-tight">The people paying you.</h2>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="panel overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="grid size-10 place-items-center rounded-xl bg-surface-raised text-text-muted"><ContactRound className="size-4" /></span>
          </div>
          <p className="mt-5 text-sm font-semibold text-text">Active Accounts</p>
          <p className="mt-1 text-2xl font-bold">{customer.activeAccounts}</p>
          <p className="mt-1 text-xs text-text-faint">Total paying customers</p>
        </div>
        <div className="panel overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="grid size-10 place-items-center rounded-xl bg-surface-raised text-text-muted"><ShieldCheck className="size-4" /></span>
          </div>
          <p className="mt-5 text-sm font-semibold text-text">Market Trust</p>
          <p className="mt-1 text-2xl font-bold">{customer.relationship}</p>
          <p className="mt-1 text-xs text-text-faint">Relationship with Sarah</p>
        </div>
        <div className="panel overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="grid size-10 place-items-center rounded-xl bg-surface-raised text-text-muted"><ActivitySquare className="size-4" /></span>
          </div>
          <p className="mt-5 text-sm font-semibold text-text">NovaRetail Churn</p>
          <p className="mt-1 text-2xl font-bold text-danger-soft">{customer.health}</p>
          <p className="mt-1 text-xs text-text-faint">{customer.signal}</p>
        </div>
      </div>
      <article className="panel p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><p className="eyebrow">Key account</p><h3 className="mt-2 text-2xl font-semibold">{customer.accountName}</h3></div><span className="w-fit rounded-full border border-danger/25 bg-danger/8 px-3 py-1 text-xs font-semibold text-danger-soft">{customer.health}</span></div><dl className="mt-6 grid gap-4 sm:grid-cols-3"><div><dt className="text-xs text-text-faint">Revenue contribution</dt><dd className="mt-1 font-mono text-lg text-text">{novaRetail?.revenueShare ?? 38}%</dd></div><div><dt className="text-xs text-text-faint">Relationship</dt><dd className="mt-1 text-lg text-text">{customer.relationship}</dd></div><div><dt className="text-xs text-text-faint">Current signal</dt><dd className="mt-1 text-sm leading-6 text-text-muted">{customer.signal}</dd></div></dl></article>
    </section>
  )
}
