"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import * as Dialog from "@radix-ui/react-dialog"
import { RotateCcw, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useSimulationStore } from "@/store/simulation-store"

export function RestartExperienceButton({ href, label = "Restart LifeShift" }: { href: string; label?: string }) {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const restart = useSimulationStore((state) => state.restart)

  function confirmRestart() {
    restart()
    setOpen(false)
    router.push(href)
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild><Button size="lg"><RotateCcw className="size-4" /> {label}</Button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-black/65 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[100] w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-line bg-ink-soft p-6 shadow-2xl focus:outline-none sm:p-8">
          <Dialog.Title className="text-2xl font-semibold">Restart this LifeShift?</Dialog.Title>
          <Dialog.Description className="mt-3 text-sm leading-6 text-text-muted">This clears the current decisions, messages, consequences, and world state. This action cannot be undone.</Dialog.Description>
          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Dialog.Close asChild><Button variant="secondary">Keep current journey</Button></Dialog.Close>
            <Button variant="danger" onClick={confirmRestart}><RotateCcw className="size-4" /> Restart journey</Button>
          </div>
          <Dialog.Close className="absolute right-3 top-3 grid size-11 cursor-pointer place-items-center rounded-xl text-text-muted transition hover:bg-surface hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus" aria-label="Close restart confirmation"><X className="size-4" /></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
