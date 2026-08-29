import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertTriangle, ArrowLeft, Clock3, Gauge, ShieldCheck, Users } from "lucide-react"
import { ExperienceVisual } from "@/components/experience/experience-visual"
import { ExperienceLaunchButton } from "@/components/experience/experience-launch-button"
import { SiteHeader } from "@/components/layout/site-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { experienceBySlug, experiences } from "@/data/experiences"
import { founderExperience } from "@/data/experiences/founder-at-22"

export function generateStaticParams() {
  return experiences.map((experience) => ({ slug: experience.slug }))
}

export default async function ExperienceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const summary = experienceBySlug(slug)
  if (!summary) notFound()
  const isFounder = summary.slug === founderExperience.slug

  return (
    <>
      <SiteHeader active="explore" />
      <main id="main-content" data-page-role="experience-briefing" className="min-h-dvh">
        <section className="relative overflow-hidden border-b border-line px-5 py-12 sm:px-8 sm:py-20">
          <div className="absolute inset-0 -z-10 fine-grid opacity-50" />
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1fr_0.85fr]">
            <div>
              <Link href="/explore" className="mb-8 inline-flex min-h-11 items-center gap-2 text-sm text-text-muted transition hover:text-text"><ArrowLeft className="size-4" /> Explore lives</Link>
              <div className="flex flex-wrap gap-2"><Badge>{summary.storyType}</Badge><Badge>{summary.category}</Badge></div>
              <h1 className="mt-6 text-balance text-5xl font-semibold tracking-[-0.055em] sm:text-7xl">{summary.title}</h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-text-muted">{summary.description}</p>
              <dl className="mt-9 grid max-w-2xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
                {[
                  [Clock3, "Duration", `${summary.duration}${isFounder ? "–20" : ""} min`],
                  [Gauge, "Difficulty", isFounder ? founderExperience.difficulty : "Coming soon"],
                  [Users, "Players", summary.players],
                  [ShieldCheck, "Source", summary.storyType],
                ].map(([Icon, label, value]) => {
                  const DetailIcon = Icon as typeof Clock3
                  return <div key={String(label)} className="bg-ink-soft p-4"><DetailIcon className="size-4 text-accent" /><dt className="mt-3 text-[10px] uppercase tracking-widest text-text-faint">{String(label)}</dt><dd className="mt-1 text-sm font-medium text-text">{String(value)}</dd></div>
                })}
              </dl>
              {isFounder ? (
                <ExperienceLaunchButton experienceId={summary.id} slug={summary.slug} />
              ) : (
                <Button size="lg" className="mt-9" disabled>Coming soon</Button>
              )}
            </div>
            <div className="relative">
              <ExperienceVisual accent={summary.accent} initials={summary.initials} title={summary.title} preload className="rounded-[32px] border border-line shadow-[0_40px_120px_rgb(0_0_0/0.35)]" />
              <div className="absolute -bottom-4 left-5 right-5 rounded-2xl border border-line bg-surface/95 p-4 backdrop-blur">
                <p className="eyebrow">The situation</p><p className="mt-2 text-sm leading-6 text-text-muted">{summary.featuredLine}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="px-5 py-20 sm:px-8">
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.7fr_1fr]">
            <div><p className="eyebrow">Before you enter</p><h2 className="mt-4 text-3xl font-semibold tracking-tight">What you&apos;ll face</h2><p className="mt-4 text-text-muted">The information is available. The answer is not.</p></div>
            {isFounder ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {founderExperience.whatYouWillFace.map((item, index) => <div key={item} className="panel flex items-center gap-4 p-5"><span className="font-mono text-xs text-accent">0{index + 1}</span><span className="font-medium">{item}</span></div>)}
                <div className="flex items-start gap-3 rounded-2xl border border-amber/25 bg-amber/7 p-5 text-sm leading-6 text-text-muted sm:col-span-2"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber" /><p>Your decisions may create consequences several stages later. There is no score and no single correct path.</p></div>
              </div>
            ) : (
              <div className="panel flex min-h-48 flex-col justify-center p-8"><p className="text-xl font-semibold">This LifeShift is being shaped.</p><p className="mt-3 text-sm leading-6 text-text-muted">The scenario, characters, and consequences are still under review. Its page will remain a briefing until the full interactive path is ready.</p><p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-text-faint">Status · Editorial development</p></div>
            )}
          </div>
        </section>
      </main>
    </>
  )
}
