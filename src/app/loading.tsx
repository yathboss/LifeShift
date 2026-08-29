import { LoaderCircle } from "lucide-react"

export default function Loading() {
  return (
    <main id="main-content" className="grid min-h-dvh place-items-center px-5" aria-busy="true" aria-live="polite">
      <div className="panel w-full max-w-md p-8 text-center">
        <LoaderCircle className="mx-auto size-6 animate-spin text-accent motion-reduce:animate-none" aria-hidden="true" />
        <p className="mt-4 font-semibold">Opening LifeShift</p>
        <p className="mt-2 text-sm text-text-muted">Restoring the story and your latest safe state…</p>
      </div>
    </main>
  )
}
