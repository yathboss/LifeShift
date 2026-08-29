export type NotificationPriority = "low" | "normal" | "high" | "critical"
export type NotificationType = "message" | "email" | "calendar" | "finance" | "customer" | "team" | "system" | "urgent"

export interface LifeNotification {
  id: string
  type: NotificationType
  title: string
  description: string
  timestamp: number
  priority: NotificationPriority
  read: boolean
  target?: {
    module: string
    resourceId?: string
  }
}

export interface Attachment {
  id: string
  name: string
  type: "document" | "link" | "image"
  resourceId?: string // Link to a DocumentResource
}

export interface Email {
  id: string
  fromCharacterId?: string
  senderName: string
  subject: string
  body: string
  receivedAt: number
  read: boolean
  attachments?: Attachment[]
  relatedEventId?: string
}

export type EventStatus = "scheduled" | "completed" | "missed" | "cancelled"

export interface CalendarEvent {
  id: string
  title: string
  startTime: number
  durationMinutes: number
  participantIds?: string[]
  status: EventStatus
  relatedEventId?: string
}

export type DocumentType = "report" | "contract" | "financial" | "note"

export interface ScenarioDocumentContent {
  text: string
  highlights?: string[]
  metadata?: Record<string, string | number>
}

export interface DocumentResource {
  id: string
  title: string
  type: DocumentType
  content: ScenarioDocumentContent
  opened: boolean
  unlockFlags?: string[]
}

export type TaskPriority = "normal" | "important" | "urgent"

export interface AttentionItem {
  id: string
  title: string
  description?: string
  priority: TaskPriority
  targetModule: string
  deadline?: number
  relatedCalendarEventId?: string
  missedFlag?: string
  status: "open" | "resolved" | "missed"
}

export interface SimulationTime {
  day: number
  minutesSinceMidnight: number
}
