"use client"

import { useState } from "react"
import { Check, Share2 } from "lucide-react"
import { Button } from "@/components/ui/button"

export function ShareResultButton({ experienceTitle, endingTitle }: { experienceTitle: string; endingTitle: string }) {
  const [shared, setShared] = useState(false)

  async function share() {
    const text = `My ${experienceTitle} LifeShift ended with “${endingTitle}”. What path would you take?`
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: "My LifeShift", text, url })
      else await navigator.clipboard.writeText(`${text} ${url}`)
      setShared(true)
      window.setTimeout(() => setShared(false), 3_000)
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      setShared(false)
    }
  }

  return <Button type="button" size="lg" variant="secondary" onClick={share}>{shared ? <Check className="size-4" /> : <Share2 className="size-4" />}{shared ? "Link copied" : "Share this result"}<span className="sr-only" aria-live="polite">{shared ? "Result link copied" : ""}</span></Button>
}
