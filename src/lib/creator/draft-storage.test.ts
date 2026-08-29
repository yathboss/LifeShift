import { describe, expect, it } from "vitest"
import { createStorySubmission, DEMO_STORY, generateCreatorDraft } from "@/lib/creator/generator"
import { createDraftRepository } from "@/lib/creator/draft-storage"

class MemoryStorage implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, value) }
}

describe("creator draft repository", () => {
  it("persists, lists, updates, and revalidates anonymous local drafts", async () => {
    const storage = new MemoryStorage()
    const repository = createDraftRepository(storage)
    const draft = await generateCreatorDraft(createStorySubmission({ rawStory: DEMO_STORY }))

    repository.save(draft)
    expect(repository.load(draft.id)?.title).toBe(draft.title)
    expect(repository.list()).toHaveLength(1)

    const updated = repository.update(draft.id, (current) => ({ ...current, status: "ready", title: "Edited title" }))
    expect(updated.status).toBe("ready")
    expect(repository.load(draft.id)?.title).toBe("Edited title")
  })

  it("quarantines corrupted local data instead of crashing the studio", () => {
    const storage = new MemoryStorage()
    storage.setItem("lifeshift-creator-drafts-v1", JSON.stringify([{ id: "broken" }]))
    const repository = createDraftRepository(storage)

    expect(repository.list()).toEqual([])
  })
})
