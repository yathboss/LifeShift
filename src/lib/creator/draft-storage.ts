import { CreatorDraftSchema, type CreatorDraft } from "@/lib/creator/schemas"

export const CREATOR_DRAFTS_KEY = "lifeshift-creator-drafts-v1"

export interface DraftRepository {
  list(): CreatorDraft[]
  load(id: string): CreatorDraft | null
  save(draft: CreatorDraft): CreatorDraft
  update(id: string, updater: (draft: CreatorDraft) => CreatorDraft): CreatorDraft
  remove(id: string): void
}

function read(storage: Storage): CreatorDraft[] {
  try {
    const raw = storage.getItem(CREATOR_DRAFTS_KEY)
    if (!raw) return []
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return value.flatMap((item) => {
      const parsed = CreatorDraftSchema.safeParse(item)
      return parsed.success ? [parsed.data] : []
    })
  } catch {
    return []
  }
}

function write(storage: Storage, drafts: CreatorDraft[]): void {
  storage.setItem(CREATOR_DRAFTS_KEY, JSON.stringify(drafts))
}

export function createDraftRepository(storage: Storage): DraftRepository {
  return {
    list: () => read(storage).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)),
    load: (draftId) => read(storage).find((draft) => draft.id === draftId) ?? null,
    save: (draftInput) => {
      const draft = CreatorDraftSchema.parse(draftInput)
      const drafts = read(storage).filter((candidate) => candidate.id !== draft.id)
      write(storage, [...drafts, draft])
      return draft
    },
    update: (draftId, updater) => {
      const current = read(storage).find((draft) => draft.id === draftId)
      if (!current) throw new Error(`Creator draft not found: ${draftId}`)
      const updated = CreatorDraftSchema.parse({ ...updater(structuredClone(current)), updatedAt: new Date().toISOString() })
      const drafts = read(storage).map((draft) => draft.id === draftId ? updated : draft)
      write(storage, drafts)
      return updated
    },
    remove: (draftId) => write(storage, read(storage).filter((draft) => draft.id !== draftId)),
  }
}

export function browserDraftRepository(): DraftRepository {
  if (typeof window === "undefined") throw new Error("Browser draft storage is only available on the client")
  return createDraftRepository(window.localStorage)
}
