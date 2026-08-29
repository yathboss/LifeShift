import Link from "next/link"
import { ArrowRight, Compass, GitBranch, Layers3, ShieldCheck, Sparkles } from "lucide-react"
import { HeroSimulation } from "@/components/landing/hero-simulation"
import { SiteHeader } from "@/components/layout/site-header"
import { Button } from "@/components/ui/button"

const steps = [
  { n: "01", title: "Enter their world", text: "Understand the resources, relationships, pressure, and incomplete information they had.", Icon: Compass },
  { n: "02", title: "Make their decisions", text: "Choose freely. Investigate, talk, negotiate, or take a path nobody suggested.", Icon: Layers3 },
  { n: "03", title: "Live with the outcome", text: "See immediate and delayed consequences, then compare your path with the original timeline.", Icon: Sparkles },
]

const differences = [
  { label: "Context", passive: "Compressed into a post", lifeshift: "Inherited before you decide" },
  { label: "Your role", passive: "Watch, react, move on", lifeshift: "Investigate, choose, take responsibility" },
  { label: "Outcome", passive: "Fixed before you arrive", lifeshift: "Responds to your decisions over time" },
  { label: "Perspective", passive: "An opinion from outside", lifeshift: "A path you can compare and reflect on" },
]

const principles = [
  { title: "The source stays visible", text: "Every Life is labelled as original, inspired, documented, or creator-submitted.", Icon: ShieldCheck },
  { title: "Decisions are not quizzes", text: "There is no moral score or hidden correct answer. Trade-offs remain trade-offs.", Icon: GitBranch },
  { title: "Reflection stays specific", text: "Results describe this playthrough—not your personality, intelligence, or worth.", Icon: Compass },
]

export default function HomePage() {
  return (
    <>
      <SiteHeader active="home" />
      <main id="main-content" data-page-role="product-overview">
        <section className="relative overflow-hidden border-b-2 border-line bg-ink px-5 pb-24 pt-16 sm:px-8 sm:pt-24 lg:pb-32">
          <div className="motion-shape absolute -left-16 top-24 size-40 rounded-full border-2 border-line bg-rose/55" aria-hidden="true" />
          <div className="motion-shape absolute -right-8 bottom-8 size-28 rounded-[28px] border-2 border-line bg-violet/50 [animation-delay:700ms]" aria-hidden="true" />
          <div className="mx-auto grid max-w-7xl items-center gap-x-16 gap-y-12 lg:grid-cols-[1.04fr_0.96fr]">
            <div className="motion-reveal relative z-10 max-w-3xl">
              <p className="eyebrow animate-rise">Interactive lives · Not passive stories</p>
              <h1 className="mt-7 text-balance text-6xl font-black leading-[0.9] tracking-[-0.07em] text-gradient sm:text-7xl lg:text-[80px]">
                What would you<br />do in their place?
              </h1>
              <p className="mt-7 max-w-2xl text-pretty text-lg leading-8 text-text-muted sm:text-xl">
                Step into someone else&apos;s situation, face the choices they faced, and discover how your decisions could change their life.
              </p>
            </div>
            <div className="relative z-10 lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <HeroSimulation />
            </div>
            <div className="motion-reveal-delay relative z-10 lg:col-start-1 lg:row-start-2 lg:-mt-8">
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/explore">Explore LifeShifts <ArrowRight className="size-4" /></Link>
                </Button>
                <Button asChild size="lg" variant="secondary">
                  <Link href="/#how-it-works">See how it works <ArrowRight className="size-4" /></Link>
                </Button>
              </div>
              <p className="mt-10 max-w-xl -rotate-1 rounded-2xl border-2 border-line bg-accent p-5 text-sm font-bold leading-6 text-text shadow-[5px_5px_0_#172033]">
                Social media lets you watch someone else&apos;s life. <span className="text-text">LifeShift lets you experience it.</span>
              </p>
            </div>
          </div>
        </section>

        <section id="difference" className="border-b-2 border-line bg-[#fff9e9] px-5 py-24 sm:px-8 lg:py-32">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
            <div className="motion-reveal lg:sticky lg:top-28">
              <p className="eyebrow">Not another story feed</p>
              <h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">Why this is different</h2>
              <p className="mt-5 max-w-xl text-lg leading-8 text-text-muted">Most platforms show you the ending and invite a reaction. LifeShift gives you the situation, withholds certainty, and asks you to make the calls.</p>
            </div>
            <div className="space-y-4" aria-label="Passive stories compared with LifeShift">
              {differences.map((item, index) => (
                <article key={item.label} className="motion-reveal grid gap-4 rounded-3xl border-2 border-line bg-white p-5 shadow-[6px_6px_0_#172033] sm:grid-cols-[0.55fr_1fr_1fr] sm:items-center sm:p-6">
                  <h3 className="flex items-center gap-3 font-black"><span className="font-mono text-xs text-violet">0{index + 1}</span>{item.label}</h3>
                  <div className="rounded-2xl border-2 border-line bg-[#f1ede2] p-4"><p className="font-mono text-[10px] font-black uppercase tracking-widest text-text-faint">Passive stories</p><p className="mt-2 text-sm leading-6 text-text-muted">{item.passive}</p></div>
                  <div className="rounded-2xl border-2 border-line bg-[#dff2ff] p-4"><p className="font-mono text-[10px] font-black uppercase tracking-widest text-text">LifeShift</p><p className="mt-2 text-sm font-semibold leading-6">{item.lifeshift}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-b-2 border-line bg-[#dff2ff] px-5 py-24 sm:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="eyebrow">From story to consequence</p>
              <h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">How LifeShift works</h2>
              <p className="mt-5 text-lg leading-8 text-text-muted">You are not asked what you would do from the outside. You inherit the context, then you live with the call.</p>
            </div>
            <ol className="relative mt-14 grid gap-5 lg:grid-cols-3">
              {steps.map(({ n, title, text, Icon }, index) => (
                <li key={title} className="motion-reveal relative rounded-3xl border-2 border-line bg-white p-7 shadow-[6px_6px_0_#172033] sm:p-8">
                  {index < steps.length - 1 && <div className="absolute right-0 top-12 hidden h-px w-8 translate-x-1/2 bg-accent/35 lg:block" />}
                  <div className="flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-full border-2 border-line bg-accent font-mono text-xs font-black text-text">{n}</span>
                    <Icon className="size-6 text-violet" strokeWidth={2.2} aria-hidden="true" />
                  </div>
                  <h3 className="mt-12 text-xl font-semibold">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-text-muted">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="about" className="bg-ink px-5 py-24 sm:px-8 lg:py-32">
          <div className="panel motion-reveal relative mx-auto max-w-7xl overflow-hidden bg-[#90d9ff] px-6 py-16 sm:px-12 sm:py-20">
            <div className="motion-shape absolute -left-10 -top-10 size-32 rounded-full border-2 border-line bg-rose" aria-hidden="true" />
            <div className="motion-shape absolute -bottom-12 -right-8 size-36 rounded-[32px] border-2 border-line bg-accent [animation-delay:900ms]" aria-hidden="true" />
            <div className="relative max-w-3xl">
              <p className="eyebrow">Designed for honest perspective</p>
              <h2 className="mt-5 text-balance text-4xl font-semibold tracking-[-0.045em] sm:text-6xl">A simulation, not a verdict.</h2>
              <p className="mt-5 text-lg leading-8 text-text-muted">LifeShift is built to make pressure and consequences understandable without pretending a life can be reduced to a score.</p>
            </div>
            <div className="relative mt-12 grid gap-4 lg:grid-cols-3">
              {principles.map(({ title, text, Icon }) => <article key={title} className="rounded-3xl border-2 border-line bg-white p-6 shadow-[5px_5px_0_#172033]"><Icon className="size-6 text-violet" aria-hidden="true" /><h3 className="mt-8 text-xl font-black">{title}</h3><p className="mt-3 text-sm leading-6 text-text-muted">{text}</p></article>)}
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t-2 border-line bg-[#172033] px-5 py-8 text-sm text-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 sm:flex-row"><span>LifeShift · Interactive life experiences</span><span>Final MVP · Stories clearly labelled by source</span></div>
      </footer>
    </>
  )
}
