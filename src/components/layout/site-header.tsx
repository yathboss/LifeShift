import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"

export function SiteHeader({ active }: { active?: "home" | "explore" | "create" }) {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-line bg-ink/95">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          <Link className="nav-link" href="/explore" aria-current={active === "explore" ? "page" : undefined}>Explore</Link>
          <Link className="nav-link" href="/#how-it-works">How it works</Link>
          <Link className="nav-link" href="/#about">The idea</Link>
        </nav>
        <Button asChild size="sm">
          <Link href="/create" aria-current={active === "create" ? "page" : undefined}>
            Share your story <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </header>
  )
}
