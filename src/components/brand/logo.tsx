import Link from "next/link"
import { Orbit } from "lucide-react"
import { cn } from "@/lib/utils"

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex min-h-11 items-center gap-2.5 font-black tracking-[-0.05em]", className)}>
      <span className="grid size-9 rotate-3 place-items-center rounded-xl border-2 border-line bg-accent text-text shadow-[3px_3px_0_#172033]">
        <Orbit className="size-5" strokeWidth={2.5} aria-hidden="true" />
      </span>
      {!compact && <span className="font-sans text-lg font-black text-text">LifeShift</span>}
    </Link>
  )
}
