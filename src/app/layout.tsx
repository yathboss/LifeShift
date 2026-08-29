import type { Metadata, Viewport } from "next"
import "./globals.css"
import { PresentationControls } from "@/components/demo/presentation-controls"

export const metadata: Metadata = {
  title: { default: "LifeShift — What would you do in their place?", template: "%s · LifeShift" },
  description: "Step into someone else's situation, face their choices, and discover how your decisions change the journey.",
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fbf8ef" }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a href="#main-content" className="sr-only z-[100] border-[3px] border-black bg-accent p-3 font-bold text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
          Skip to content
        </a>
        {children}
        <PresentationControls />
      </body>
    </html>
  )
}
