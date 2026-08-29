import Link from "next/link"
import { Compass } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return <main id="main-content" className="flex min-h-dvh items-center justify-center px-5"><div className="panel max-w-lg p-10 text-center"><Compass className="mx-auto size-8 text-accent" /><p className="eyebrow mt-5">Path unavailable</p><h1 className="mt-3 text-3xl font-semibold">This life hasn&apos;t been written.</h1><p className="mt-4 leading-7 text-text-muted">Return to the experience library and choose another situation.</p><Button asChild className="mt-7"><Link href="/explore">Explore LifeShifts</Link></Button></div></main>
}
