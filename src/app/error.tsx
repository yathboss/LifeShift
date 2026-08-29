"use client"

import { useEffect } from "react"
import { AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error) }, [error])
  return <main id="main-content" className="flex min-h-dvh items-center justify-center px-5"><div className="panel max-w-lg p-10 text-center"><AlertTriangle className="mx-auto size-8 text-danger-soft" /><p className="eyebrow mt-5 !text-danger-soft">Experience interrupted</p><h1 className="mt-3 text-3xl font-semibold">The timeline hit an unexpected turn.</h1><p className="mt-4 leading-7 text-text-muted">Your local progress is still stored. Try loading this moment again.</p><Button className="mt-7" onClick={reset}>Try again</Button></div></main>
}
