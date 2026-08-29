import type { Metadata } from "next"
import { CreateStoryForm } from "@/components/creator/create-story-form"
import { SiteHeader } from "@/components/layout/site-header"

export const metadata: Metadata = { title: "Share your story", description: "Turn an important decision from your life into a playable LifeShift." }

export default function CreatePage() {
  return (
    <>
      <SiteHeader active="create" />
      <main id="main-content" data-page-role="story-intake" className="px-5 py-12 sm:px-8 sm:py-18">
        <CreateStoryForm />
      </main>
    </>
  )
}
