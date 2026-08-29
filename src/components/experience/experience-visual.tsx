import Image from "next/image"
import { Activity, BriefcaseBusiness, Code2, Compass, Mic2, Plane } from "lucide-react"
import { cn } from "@/lib/utils"

const visualConfig = {
  cyan: { className: "visual-cyan", Icon: Code2 },
  violet: { className: "visual-violet", Icon: Compass },
  rose: { className: "visual-rose", Icon: Mic2 },
  amber: { className: "visual-amber", Icon: BriefcaseBusiness },
} as const

const scenarioImages: Record<string, string> = {
  "Founder at 22": "/images/lives/founder-at-22.png",
  "Move Abroad Alone": "/images/lives/move-abroad-alone.png",
  "Creator Under Fire": "/images/lives/creator-under-fire.png",
  "First Night On Call": "/images/lives/first-night-on-call.png",
  "The Acquisition Offer": "/images/lives/the-acquisition-offer.png",
  "Starting Over": "/images/lives/starting-over.png",
  "The Last Seat": "/images/lives/the-last-seat.png",
}

export function ExperienceVisual({
  accent,
  initials,
  title,
  preload = false,
  className,
}: {
  accent: string
  initials: string
  title: string
  preload?: boolean
  className?: string
}) {
  const config = visualConfig[accent as keyof typeof visualConfig] ?? { className: "visual-cyan", Icon: Activity }
  const Icon = title.includes("Abroad") ? Plane : config.Icon
  const imageSrc = scenarioImages[title]

  return (
    <div className={cn("experience-visual", config.className, className)}>
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt={`Editorial visualization for ${title}`}
          fill
          preload={preload}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="experience-photo"
          data-scenario-image="true"
        />
      ) : (
        <>
          <div className="visual-grid" />
          <div className="visual-orb visual-orb-one" />
          <div className="visual-orb visual-orb-two" />
        </>
      )}
      <div className="relative z-10 flex h-full flex-col justify-between p-5">
        <div className="flex items-center justify-between">
          <span className="rounded-lg border-2 border-line bg-white/95 px-2 py-1 font-mono text-[10px] font-black uppercase tracking-[0.12em] text-text shadow-[2px_2px_0_#172033]">LifeShift // {initials}</span>
          <span className="grid size-9 place-items-center rounded-full border-2 border-line bg-accent text-text shadow-[2px_2px_0_#172033]">
            <Icon className="size-4.5" strokeWidth={2.5} aria-hidden="true" />
          </span>
        </div>
        <div>
          <p className="inline-flex rounded-lg border-2 border-line bg-white/95 px-3 py-1 font-sans text-3xl font-black tracking-[-0.08em] text-text shadow-[3px_3px_0_#172033]">{initials}</p>
        </div>
      </div>
    </div>
  )
}
