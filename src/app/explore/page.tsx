import { ExploreBrowser } from "@/components/explore/explore-browser"
import { SiteHeader } from "@/components/layout/site-header"

export const metadata = { title: "Explore experiences" }

export default function ExplorePage() {
  return (
    <>
      <SiteHeader active="explore" />
      <main id="main-content" data-page-role="experience-library" className="min-h-dvh px-5 pb-24 pt-16 sm:px-8 sm:pt-20">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow">Experience library</p>
          <h1 className="mt-4 max-w-3xl text-balance text-5xl font-semibold tracking-[-0.05em] sm:text-6xl">Choose a life. Inherit the pressure.</h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-text-muted">Every LifeShift gives you the context, constraints, and relationships behind a defining sequence of decisions.</p>
          <ExploreBrowser />
        </div>
      </main>
    </>
  )
}
