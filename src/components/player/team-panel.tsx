"use client"

import { UsersRound, BrainCircuit, HeartHandshake } from "lucide-react"
import { getRelationshipPresentation, getTeamPresentation } from "@/lib/simulation/selectors"
import { useSimulationStore } from "@/store/simulation-store"

export function TeamPanel() {
  const playthrough = useSimulationStore((state) => state.playthrough)
  const experience = useSimulationStore((state) => state.experience)
  if (!playthrough) return null

  const team = getTeamPresentation(playthrough.worldState)

  return (
    <section aria-labelledby="team-heading" className="space-y-5">
      <div>
        <p className="eyebrow">Team & Culture</p>
        <h2 id="team-heading" className="mt-2 text-3xl font-semibold tracking-tight">Your people.</h2>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="panel overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="grid size-10 place-items-center rounded-xl bg-surface-raised text-text-muted"><UsersRound className="size-4" /></span>
          </div>
          <p className="mt-5 text-sm font-semibold text-text">Overall Morale</p>
          <p className="mt-1 text-2xl font-bold">{team.morale}</p>
          <p className="mt-1 text-xs text-text-faint">Visible team energy</p>
        </div>
        <div className="panel overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="grid size-10 place-items-center rounded-xl bg-surface-raised text-text-muted"><HeartHandshake className="size-4" /></span>
          </div>
          <p className="mt-5 text-sm font-semibold text-text">Co-founder Alignment</p>
          <p className="mt-1 text-2xl font-bold">{team.cofounderRelationship}</p>
          <p className="mt-1 text-xs text-text-faint">Relationship with Rohan</p>
        </div>
        <div className="panel overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="grid size-10 place-items-center rounded-xl bg-surface-raised text-text-muted"><BrainCircuit className="size-4" /></span>
          </div>
          <p className="mt-5 text-sm font-semibold text-text">Workload signal</p>
          <p className="mt-1 text-2xl font-bold">{team.workload}</p>
          <p className="mt-1 text-xs text-text-faint">{team.concern}</p>
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {experience.team.map((member) => {
          const characterId = member.id === "rohan" || member.id === "meera" ? member.id : null
          return <article key={member.id} className="panel p-5"><div className="flex items-start justify-between gap-4"><div><h3 className="font-semibold">{member.name}</h3><p className="mt-1 text-xs text-text-muted">{member.role}</p></div><span className="rounded-full border border-line bg-surface px-3 py-1 text-[10px]">{member.workload} workload</span></div><dl className="mt-5 grid gap-3 text-xs sm:grid-cols-2"><div><dt className="text-text-faint">Current signal</dt><dd className="mt-1 text-text">{member.status}</dd></div>{characterId && <div><dt className="text-text-faint">Relationship</dt><dd className="mt-1 text-text">{getRelationshipPresentation(playthrough.worldState, characterId)}</dd></div>}<div><dt className="text-text-faint">Compensation</dt><dd className="mt-1 font-mono text-text">â‚¹{member.salary.toLocaleString("en-IN")} / month</dd></div></dl></article>
        })}
      </div>
    </section>
  )
}
