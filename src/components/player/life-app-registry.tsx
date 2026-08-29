"use client"

import dynamic from "next/dynamic"
import {
  CalendarDays,
  CircleDollarSign,
  ContactRound,
  FileText,
  Home,
  Mail,
  MessageSquareText,
  Phone,
  UsersRound,
  type LucideIcon,
} from "lucide-react"
import { HomePanel } from "@/components/player/home-panel"
import type { PlayerModule } from "@/types/lifeshift"

function ModuleLoading() {
  return <div role="status" className="panel min-h-72 animate-pulse p-6 text-sm text-text-muted motion-reduce:animate-none">Loading moduleâ€¦</div>
}

const MessagesPanel = dynamic(() => import("@/components/player/messages-panel").then((module) => module.MessagesPanel), { loading: ModuleLoading })
const EmailPanel = dynamic(() => import("@/components/player/email-panel").then((module) => module.EmailPanel), { loading: ModuleLoading })
const CallsPanel = dynamic(() => import("@/components/player/calls-panel").then((module) => module.CallsPanel), { loading: ModuleLoading })
const FinancePanel = dynamic(() => import("@/components/player/finance-panel").then((module) => module.FinancePanel), { loading: ModuleLoading })
const TeamPanel = dynamic(() => import("@/components/player/team-panel").then((module) => module.TeamPanel), { loading: ModuleLoading })
const CustomersPanel = dynamic(() => import("@/components/player/customers-panel").then((module) => module.CustomersPanel), { loading: ModuleLoading })
const CalendarPanel = dynamic(() => import("@/components/player/calendar-panel").then((module) => module.CalendarPanel), { loading: ModuleLoading })
const FilesPanel = dynamic(() => import("@/components/player/files-panel").then((module) => module.FilesPanel), { loading: ModuleLoading })

export interface LifeAppDefinition {
  id: PlayerModule
  label: string
  Icon: LucideIcon
  Component: React.ComponentType
}

export const lifeAppRegistry = {
  home: { id: "home", label: "Home", Icon: Home, Component: HomePanel },
  messages: { id: "messages", label: "Messages", Icon: MessageSquareText, Component: MessagesPanel },
  email: { id: "email", label: "Email", Icon: Mail, Component: EmailPanel },
  calls: { id: "calls", label: "Calls", Icon: Phone, Component: CallsPanel },
  finance: { id: "finance", label: "Finance", Icon: CircleDollarSign, Component: FinancePanel },
  team: { id: "team", label: "Team", Icon: UsersRound, Component: TeamPanel },
  customers: { id: "customers", label: "Customers", Icon: ContactRound, Component: CustomersPanel },
  calendar: { id: "calendar", label: "Calendar", Icon: CalendarDays, Component: CalendarPanel },
  files: { id: "files", label: "Files", Icon: FileText, Component: FilesPanel },
} satisfies Record<PlayerModule, LifeAppDefinition>

export function getLifeApps(modules: readonly PlayerModule[]): LifeAppDefinition[] {
  return modules.map((module) => lifeAppRegistry[module])
}
