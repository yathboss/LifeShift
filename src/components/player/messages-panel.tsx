"use client"

import { FormEvent, useEffect, useMemo, useState } from "react"
import { FileText, RotateCcw, Send } from "lucide-react"
import { cn } from "@/lib/utils"
import { useSimulationStore } from "@/store/simulation-store"

export function MessagesPanel() {
  const [activeCharacter, setActiveCharacter] = useState("rohan")
  const [draft, setDraft] = useState("")
  const [lastSent, setLastSent] = useState("")
  const messages = useSimulationStore((state) => state.messages)
  const experience = useSimulationStore((state) => state.experience)
  const aiStatus = useSimulationStore((state) => state.aiStatus)
  const aiError = useSimulationStore((state) => state.aiError)
  const sendCharacterMessage = useSimulationStore((state) => state.sendCharacterMessage)
  const markConversationRead = useSimulationStore((state) => state.markConversationRead)
  const openDocument = useSimulationStore((state) => state.openDocument)
  const selectedCharacterId = experience.characters.some((item) => item.id === activeCharacter) ? activeCharacter : experience.characters[0]?.id ?? activeCharacter
  const character = experience.characters.find((item) => item.id === selectedCharacterId) ?? experience.characters[0]
  const thread = useMemo(() => messages.filter((message) => message.characterId === selectedCharacterId), [messages, selectedCharacterId])
  const typing = aiStatus?.type === "character" && aiStatus.characterId === selectedCharacterId

  useEffect(() => {
    markConversationRead(selectedCharacterId)
  }, [selectedCharacterId, markConversationRead])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!draft.trim() || typing) return
    const message = draft
    setDraft("")
    setLastSent(message)
    await sendCharacterMessage(selectedCharacterId, message)
  }

  return (
    <section aria-labelledby="messages-heading" className="overflow-hidden rounded-2xl border border-line bg-ink-soft md:grid md:min-h-[570px] md:grid-cols-[220px_1fr]">
      <div className="border-b border-line p-3 md:border-b-0 md:border-r">
        <h2 id="messages-heading" className="px-2 py-3 text-lg font-semibold">Messages</h2>
        <div className="flex gap-2 overflow-x-auto md:block md:space-y-1">
          {experience.characters.map((item) => (
            <button key={item.id} type="button" onClick={() => setActiveCharacter(item.id)} className={cn("flex min-h-14 min-w-48 cursor-pointer items-center gap-3 rounded-xl p-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus md:w-full md:min-w-0", selectedCharacterId === item.id ? "bg-surface-raised" : "hover:bg-surface")}> 
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet/12 text-xs font-semibold text-violet">{item.initials}</span>
              <span className="min-w-0"><span className="block truncate text-sm font-medium">{item.name.split(" ")[0]}</span><span className="block truncate text-xs text-text-faint">{item.role}</span></span>
              {messages.some((message) => message.characterId === item.id && message.unread) && <span className="ml-auto size-2 rounded-full bg-accent" aria-label="Unread message" />}
            </button>
          ))}
        </div>
      </div>
      <div className="flex min-h-[500px] flex-col">
        <header className="flex items-center justify-between border-b border-line px-5 py-4"><div><p className="font-medium">{character.name}</p><p className="text-xs text-text-faint">{character.role}</p></div><span className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-success"><span className="size-1.5 rounded-full bg-success" /> available</span></header>
        <div className="flex-1 space-y-3 overflow-y-auto p-5" aria-live="polite">
          <div className="mb-5 flex flex-col items-center justify-center pt-4">
            <span className="grid size-16 place-items-center rounded-full bg-violet/12 text-2xl font-semibold text-violet">{character.initials}</span>
            <p className="mt-2 text-sm font-semibold">{character.name}</p>
            <p className="text-xs text-text-muted">{character.role}</p>
          </div>
          {thread.map((message) => {
            const attachments = message.attachments ?? []
            
            return (
              <div key={message.id} className={cn("flex flex-col max-w-[80%]", message.fromPlayer ? "ml-auto items-end" : "mr-auto items-start")}>
                <div className={cn("rounded-2xl px-4 py-2.5 text-[15px] leading-6", message.fromPlayer ? "bg-accent text-ink rounded-br-sm" : "bg-surface text-text rounded-bl-sm")}>
                  <p>{message.body}</p>
                  
                  {attachments.map((attachment) => (
                    <button key={attachment.id} type="button" onClick={() => attachment.resourceId && openDocument(attachment.resourceId)} disabled={!attachment.resourceId} className={cn("mb-1 mt-3 flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border p-3 text-left transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50", message.fromPlayer ? "border-ink/20 bg-ink/10" : "border-line bg-ink/30")}> 
                      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-accent/20 text-accent">
                        <FileText className="size-4" aria-hidden="true" />
                      </span>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{attachment.name}</span>
                        <span className="text-[10px] capitalize opacity-70">{attachment.type}</span>
                      </div>
                    </button>
                  ))}
                </div>
                <span className={cn("mt-1 font-mono text-[9px] text-text-faint", message.fromPlayer ? "mr-1" : "ml-1")}>{message.time}</span>
              </div>
            )
          })}
          
          {typing && <div className="flex max-w-[80%] items-start mr-auto"><div className="w-fit rounded-2xl rounded-bl-sm bg-surface px-4 py-3" aria-label={`${character.name} is typing`}><span className="inline-flex gap-1"><i className="size-1.5 animate-bounce rounded-full bg-text-faint motion-reduce:animate-none" /><i className="size-1.5 animate-bounce rounded-full bg-text-faint [animation-delay:120ms] motion-reduce:animate-none" /><i className="size-1.5 animate-bounce rounded-full bg-text-faint [animation-delay:240ms] motion-reduce:animate-none" /></span></div></div>}
          {aiError && <div role="status" className="flex max-w-xl items-center justify-between gap-3 rounded-xl border border-amber/25 bg-amber/7 p-3 text-xs leading-5 text-amber"><span>{aiError}</span>{lastSent && <button type="button" disabled={typing} onClick={() => setDraft(lastSent)} className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-3 font-semibold hover:bg-amber/10 disabled:opacity-40"><RotateCcw className="size-3.5" /> Retry</button>}</div>}
        </div>
        <form onSubmit={submit} className="border-t border-line p-3">
          <label htmlFor="message-reply" className="sr-only">Reply to {character.name}</label>
          <div className="flex gap-2"><input id="message-reply" value={draft} maxLength={2000} disabled={typing} onChange={(event) => setDraft(event.target.value)} placeholder={`Reply to ${character.name.split(" ")[0]}…`} className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 text-base text-text outline-none transition placeholder:text-text-faint focus:border-accent/50 focus:ring-2 focus:ring-accent/15 disabled:cursor-wait disabled:opacity-60" /><button type="submit" disabled={!draft.trim() || typing} aria-label="Send message" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-accent text-ink transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40"><Send className="size-4" /></button></div><p className="mt-2 text-right font-mono text-[10px] text-text-faint" aria-live="polite">{draft.length}/2000</p>
        </form>
      </div>
    </section>
  )
}
