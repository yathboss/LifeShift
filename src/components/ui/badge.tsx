import type { HTMLAttributes } from "react"
import { cn } from "@/lib/utils"

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border-2 border-line bg-accent px-3 py-1 font-mono text-[11px] font-black uppercase tracking-[0.08em] text-text",
        className,
      )}
      {...props}
    />
  )
}
