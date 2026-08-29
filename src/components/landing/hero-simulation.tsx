import Image from "next/image"
import { BellRing, Clock3, TrendingDown } from "lucide-react"

export function HeroSimulation() {
  return (
    <div data-motion="hero-media" className="motion-float relative mx-auto w-full max-w-[620px] lg:mx-0">
      <div className="absolute -inset-3 rotate-3 rounded-[34px] border-2 border-line bg-rose" aria-hidden="true" />
      <div className="absolute -inset-3 -rotate-2 translate-x-3 -translate-y-3 rounded-[34px] border-2 border-line bg-accent" aria-hidden="true" />

      <div className="panel relative overflow-hidden bg-white p-3 sm:p-4">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] border-2 border-line bg-surface-raised">
          <Image
            src="/images/lives/founder-at-22.png"
            alt="A young founder considering a difficult decision while his team works behind him"
            fill
            sizes="(max-width: 1024px) 100vw, 48vw"
            className="object-cover"
            preload
            data-scenario-image="true"
          />
          <div className="absolute left-4 top-4 flex items-center gap-2 rounded-xl border-2 border-line bg-white/95 px-3 py-2 text-xs font-black shadow-[3px_3px_0_#172033]">
            <Clock3 className="size-4" aria-hidden="true" /> Day 143 · 09:42 AM
          </div>
          <div className="absolute bottom-4 left-4 rounded-xl border-2 border-line bg-accent px-4 py-2 shadow-[3px_3px_0_#172033]">
            <p className="font-mono text-[10px] font-black uppercase tracking-wider">You are Aarav</p>
            <p className="mt-0.5 font-black">Founder · Age 22</p>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="rounded-2xl border-2 border-line bg-[#eef3fa] p-4">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border-2 border-line bg-rose">
                <BellRing className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-[10px] font-black uppercase tracking-widest text-danger-soft">Decision incoming</p>
                <p className="mt-1 text-sm font-black leading-5">Your biggest customer may leave today.</p>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-2xl border-2 border-line bg-accent px-4 py-3 sm:block sm:min-w-32">
            <TrendingDown className="size-5" aria-hidden="true" />
            <div className="sm:mt-3">
              <p className="font-mono text-[9px] font-black uppercase tracking-wider">Runway</p>
              <p className="metric-number text-xl font-black">5.2 mo</p>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-6 -right-3 hidden rotate-2 rounded-xl border-2 border-line bg-violet px-4 py-3 text-white shadow-[4px_4px_0_#172033] sm:block">
        <p className="font-mono text-[10px] font-black uppercase tracking-widest">You decide what happens next</p>
      </div>
    </div>
  )
}
