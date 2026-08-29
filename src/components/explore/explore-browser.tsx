"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import { ExperienceCard } from "@/components/experience/experience-card"
import { experiences } from "@/data/experiences"

const filters = ["All", "Career", "Startup", "Creator", "Technology", "Life", "QuickShift"]

export function ExploreBrowser() {
  const [filter, setFilter] = useState("All")
  const filtered = useMemo(() => {
    if (filter === "All") return experiences
    if (filter === "QuickShift") return experiences.filter((experience) => experience.duration <= 8)
    return experiences.filter((experience) => experience.category === filter)
  }, [filter])

  return (
    <>
      <div className="sticky top-18 z-30 -mx-5 border-b border-line bg-ink/90 px-5 py-4 backdrop-blur-xl sm:-mx-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter experiences">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              aria-pressed={filter === item}
              className={`min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-medium transition ${filter === item ? "border-accent/50 bg-accent/12 text-accent" : "border-line bg-surface text-text-muted hover:border-line-strong hover:text-text"}`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <section className="mt-12">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-2xl font-semibold tracking-tight">{filter === "All" ? "All LifeShifts" : `${filter} experiences`}</h2>
            <span className="text-sm text-text-faint">{filtered.length} found</span>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((experience, index) => <ExperienceCard key={experience.id} experience={experience} priority={index < 4} />)}
          </div>
        </section>
      ) : (
        <div className="panel mt-12 flex min-h-64 flex-col items-center justify-center p-8 text-center">
          <Search className="size-7 text-text-faint" />
          <h2 className="mt-4 text-xl font-semibold">No lives here yet</h2>
          <p className="mt-2 text-sm text-text-muted">New experiences are being shaped for this category.</p>
        </div>
      )}
    </>
  )
}
