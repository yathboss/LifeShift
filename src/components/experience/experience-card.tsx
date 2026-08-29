import Link from "next/link"
import { ArrowUpRight, Clock3, Users } from "lucide-react"
import { ExperienceVisual } from "@/components/experience/experience-visual"
import { Badge } from "@/components/ui/badge"
import type { ExperienceSummary } from "@/types/lifeshift"

export function ExperienceCard({ experience, priority = false }: { experience: ExperienceSummary; priority?: boolean }) {
  return (
    <Link
      href={`/experience/${experience.slug}`}
      aria-label={`${experience.title} — ${experience.duration} min`}
      data-priority={priority || undefined}
      className="group block min-w-0 rounded-[28px] focus-visible:outline-none"
    >
      <article className="brutal-card h-full overflow-hidden rounded-[28px] border-2 border-line bg-white shadow-[7px_7px_0_#172033] transition duration-200 group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:shadow-[10px_10px_0_#172033] motion-reduce:transform-none">
        <ExperienceVisual accent={experience.accent} initials={experience.initials} title={experience.title} preload={priority} />
        <div className="p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <Badge>{experience.category}</Badge>
            {!experience.playable && <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-faint">Coming soon</span>}
          </div>
          <h3 className="flex items-center justify-between gap-3 text-xl font-black tracking-[-0.04em] text-text">
            {experience.title}
            <ArrowUpRight className="size-5 shrink-0 text-text transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={2.5} aria-hidden="true" />
          </h3>
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-text-muted">{experience.description}</p>
          <div className="mt-5 flex items-center gap-4 border-t-2 border-line pt-4 text-xs text-text-faint">
            <span className="flex items-center gap-1.5"><Clock3 className="size-3.5" /> {experience.duration} min</span>
            <span className="flex items-center gap-1.5"><Users className="size-3.5" /> {experience.players}</span>
            <span className="ml-auto truncate">{experience.storyType}</span>
          </div>
        </div>
      </article>
    </Link>
  )
}
