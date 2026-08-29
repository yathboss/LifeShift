import type { Metadata } from "next"
import { StoryAdmin } from "@/components/creator/story-admin"

export const metadata: Metadata = { title: "Story review" }

export default function StoryAdminPage() { return <StoryAdmin /> }
