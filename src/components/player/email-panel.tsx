"use client"

import { useState } from "react"
import { ArrowLeft, MailOpen, Paperclip } from "lucide-react"
import { cn, formatTime } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"

export function EmailPanel() {
  const playthrough = useSimulationStore((state) => state.playthrough)
  const setModule = useSimulationStore((state) => state.setModule)
  const activeResourceId = useSimulationStore((state) => state.activeResourceId)
  const openEmail = useSimulationStore((state) => state.openEmail)
  const openDocument = useSimulationStore((state) => state.openDocument)
  const [selected, setSelected] = useState<string | null>(activeResourceId)
  
  if (!playthrough) return null
  const emails = Object.values(playthrough.worldState.emails).sort((a, b) => b.receivedAt - a.receivedAt)
  const targetId = activeResourceId ?? selected
  const email = emails.find((item) => item.id === targetId)
  const unreadCount = emails.filter(e => !e.read).length

  return (
    <section aria-labelledby="email-heading" className="overflow-hidden rounded-2xl border border-line bg-ink-soft md:grid md:min-h-[570px] md:grid-cols-[290px_1fr]">
      <div className={cn("border-r border-line", email ? "hidden md:block" : "")}> 
        <div className="border-b border-line p-5">
          <h2 id="email-heading" className="text-lg font-semibold">Inbox</h2>
          <p className="mt-1 text-xs text-text-faint">{unreadCount} unread · {emails.length} total</p>
        </div>
        <div className="max-h-[500px] overflow-y-auto">
          {emails.map((item) => (
            <button key={item.id} type="button" onClick={() => { setSelected(item.id); openEmail(item.id) }} className={cn("w-full cursor-pointer border-b border-line p-4 text-left transition hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus", email?.id === item.id && "bg-surface-raised")}> 
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium">{item.senderName}</span>
                {!item.read && <span className="size-1.5 shrink-0 rounded-full bg-accent" />}
                <span className="ml-auto shrink-0 font-mono text-[9px] text-text-faint">{formatTime(item.receivedAt)}</span>
              </div>
              <p className="mt-2 truncate text-xs font-medium text-text-muted">{item.subject}</p>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-text-faint">{item.body.substring(0, 80)}...</p>
            </button>
          ))}
        </div>
      </div>
      <div className={cn("min-h-[500px]", !email && "hidden md:block")}> 
        {email ? (
          <article>
            <header className="border-b border-line p-5">
              <button type="button" onClick={() => { setSelected(null); setModule("email") }} className="mb-4 inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm text-text-muted md:hidden"><ArrowLeft className="size-4" /> Inbox</button>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold text-text">{email.subject}</h3>
                  <p className="mt-2 text-sm text-text-muted">From {email.senderName}</p>
                </div>
                <span className="font-mono text-[10px] text-text-faint">{formatTime(email.receivedAt)}</span>
              </div>
            </header>
            <div className="max-w-3xl space-y-5 p-6 text-sm leading-7 text-text-muted whitespace-pre-wrap">
              {email.body}
            </div>
            {email.attachments && email.attachments.length > 0 && (
              <div className="px-6 pb-6">
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-text-faint">Attachments</p>
                <div className="flex flex-wrap gap-3">
                  {email.attachments.map(att => (
                    <button key={att.id} type="button" onClick={() => att.resourceId ? openDocument(att.resourceId) : setModule("files")} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface p-3 transition hover:border-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
                      <Paperclip className="size-4 text-accent" />
                      <span className="text-sm font-medium">{att.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </article>
        ) : (
          <div className="flex h-full min-h-[500px] flex-col items-center justify-center text-center">
            <MailOpen className="size-7 text-text-faint" />
            <p className="mt-4 text-sm text-text-muted">{emails.length === 0 ? "Inbox is empty." : "Select an email to read."}</p>
          </div>
        )}
      </div>
    </section>
  )
}
