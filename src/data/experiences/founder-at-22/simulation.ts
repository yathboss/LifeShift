import type { ConsequencePresentation, SimulationScenario } from "@/types/simulation"

function outcome(
  id: string,
  eyebrow: string,
  title: string,
  narrative: string,
  notes: string[] = [],
): ConsequencePresentation {
  return { id, eyebrow, title, narrative, notes }
}

export const founderScenario: SimulationScenario = {
  id: "founder-22",
  slug: "founder-at-22",
  version: 2,
  firstAnchorId: "customer",
  firstEventId: "customer-crisis",
  initialState: {
    day: 143,
    time: 582,
    company: {
      cash: 840_000,
      monthlyRevenue: 120_000,
      monthlyExpenses: 280_000,
      customers: 14,
      teamSize: 5,
      valuation: 68_000_000,
      founderEquity: 80,
      operating: true,
    },
    metrics: {
      customerTrust: 58,
      teamMorale: 72,
      investorConfidence: 64,
      founderStress: 43,
      productStability: 52,
      publicReputation: 61,
    },
    relationships: { rohanTrust: 82, meeraTrust: 68, sarahTrust: 42, vikramTrust: 64 },
    hiddenState: {
      rohanResentment: 12,
      meeraFlightRisk: 45,
      investorDesperation: 36,
      founderBurnout: 31,
      novaRetailChurnRisk: 62,
      teamLoyalty: 71,
      technicalDebt: 57,
      relationshipTension: 18,
    },
    flags: {},
    inventory: {},
    unlockedInformation: [],
    completedEvents: [],
    pendingConsequences: [],
    emails: {
      "email-1": {
        id: "email-1",
        fromCharacterId: "sarah",
        senderName: "Sarah Fernandes",
        subject: "URGENT: Production Reliability",
        body: "Aarav,\n\nWe need to understand why we should continue with this platform. The latest outage is unacceptable. We have an escalation call at 11:00 AM. I expect answers.",
        receivedAt: 558,
        read: false,
        attachments: [{ id: "att-email-incident", name: "incident-report-143.pdf", type: "document", resourceId: "doc-incident" }]
      }
    },
    calendar: {
      "cal-1": {
        id: "cal-1",
        title: "NovaRetail Escalation Call",
        startTime: 660, // 11:00 AM
        durationMinutes: 30,
        participantIds: ["sarah"],
        status: "scheduled"
      },
      "cal-2": {
        id: "cal-2",
        title: "Engineering Roadmap",
        startTime: 840, // 2:00 PM
        durationMinutes: 60,
        participantIds: ["rohan"],
        status: "scheduled"
      },
      "cal-3": {
        id: "cal-3",
        title: "Meera Compensation Discussion",
        startTime: 960, // 4:00 PM
        durationMinutes: 45,
        participantIds: ["meera"],
        status: "scheduled"
      }
    },
    documents: {
      "doc-incident": {
        id: "doc-incident",
        title: "incident-report-143.pdf",
        type: "report",
        content: {
          text: "Root Cause: Database connection pool exhaustion during peak load. Recommendation: Upgrade database tier and refactor connection pooling. Estimated time: 2 weeks.",
          highlights: ["Database connection pool exhaustion", "2 weeks"]
        },
        opened: false,
        unlockFlags: ["readIncidentReport"]
      }
    },
    notifications: {
      "notif-1": {
        id: "notif-1",
        type: "urgent",
        title: "NovaRetail Escalation",
        description: "Sarah Fernandes sent an urgent email.",
        timestamp: 558,
        priority: "critical",
        read: false,
        target: { module: "email", resourceId: "email-1" }
      }
    },
    tasks: {
      "task-1": {
        id: "task-1",
        title: "NovaRetail escalation",
        description: "Customer escalation call",
        priority: "urgent",
        targetModule: "calls",
        deadline: 660,
        relatedCalendarEventId: "cal-1",
        missedFlag: "ignoredSarahCall",
        status: "open"
      }
    },
  },
  anchors: [
    {
      id: "customer",
      title: "The Customer",
      order: 1,
      variants: [
        {
          id: "opening-crisis",
          eventId: "customer-crisis",
          content: {
            eyebrow: "Anchor 01 · Customer crisis",
            title: "NovaRetail is one outage away from leaving.",
            description: "Sarah expects ownership, evidence, and a plan before the 11:00 AM escalation call.",
            signal: "38% of revenue is exposed.",
          },
        },
      ],
    },
    {
      id: "team",
      title: "The Team",
      order: 2,
      variants: [
        {
          id: "overloaded-team",
          eventId: "team-compensation",
          conditions: { path: "metrics.teamMorale", operator: "lt", value: 68 },
          content: {
            eyebrow: "Anchor 02 · Team pressure",
            title: "Meera asks for clarity after another punishing week.",
            description: "The customer response increased the load. Her outside offer now feels less theoretical.",
            signal: "The room is more frustrated than it was this morning.",
          },
        },
        {
          id: "compensation-review",
          eventId: "team-compensation",
          content: {
            eyebrow: "Anchor 02 · Team pressure",
            title: "Meera has an offer from another company.",
            description: "She would prefer to stay, but needs compensation, authority, or a believable timeline.",
          },
        },
      ],
    },
    {
      id: "investor",
      title: "The Offer",
      order: 3,
      variants: [
        {
          id: "strong-leverage",
          eventId: "investor-offer",
          conditions: {
            all: [
              { path: "metrics.customerTrust", operator: "gte", value: 70 },
              { path: "metrics.productStability", operator: "gte", value: 60 },
            ],
          },
          content: {
            eyebrow: "Anchor 03 · Investor offer",
            title: "The company enters the room with leverage.",
            description: "Customer confidence and a credible reliability plan make Vikram's money useful rather than essential.",
            signal: "The terms may be negotiable.",
          },
        },
        {
          id: "weak-leverage",
          eventId: "investor-offer",
          conditions: { path: "metrics.customerTrust", operator: "lt", value: 45 },
          content: {
            eyebrow: "Anchor 03 · Investor offer",
            title: "Vikram knows the runway clock is loud.",
            description: "NovaRetail remains uncertain, weakening your ability to push back on control.",
            signal: "The same cheque now carries more weight.",
          },
        },
        {
          id: "balanced-leverage",
          eventId: "investor-offer",
          content: {
            eyebrow: "Anchor 03 · Investor offer",
            title: "₹1.5 crore arrives with governance attached.",
            description: "Eighteen percent equity, a board seat, and veto rights could end survival mode while changing who controls it.",
          },
        },
      ],
    },
    {
      id: "conflict",
      title: "The Conflict",
      order: 4,
      variants: [
        {
          id: "departure-threat",
          eventId: "cofounder-conflict",
          conditions: { path: "relationships.rohanTrust", operator: "lt", value: 30 },
          content: {
            eyebrow: "Anchor 04 · Founder relationship",
            title: "Rohan says he may leave.",
            description: "Investor control, technical debt, and accumulated exclusion have turned disagreement into an exit conversation.",
            signal: "The company can survive while the founding relationship does not.",
          },
        },
        {
          id: "constructive",
          eventId: "cofounder-conflict",
          conditions: { path: "relationships.rohanTrust", operator: "gte", value: 70 },
          content: {
            eyebrow: "Anchor 04 · Founder relationship",
            title: "Rohan disagrees, but stays in the room.",
            description: "The relationship has enough trust for a hard conversation about authority and technical priorities.",
          },
        },
        {
          id: "strained",
          eventId: "cofounder-conflict",
          content: {
            eyebrow: "Anchor 04 · Founder relationship",
            title: "Rohan has stopped volunteering what he thinks.",
            description: "He still works, but the friendship no longer absorbs the tension between survival and control.",
          },
        },
      ],
    },
    {
      id: "final",
      title: "The Final Crisis",
      order: 5,
      variants: [
        {
          id: "founder-crisis",
          eventId: "final-crisis",
          conditions: {
            all: [
              { path: "metrics.founderStress", operator: "gte", value: 82 },
              { path: "relationships.rohanTrust", operator: "lt", value: 35 },
            ],
          },
          content: {
            eyebrow: "Final anchor · Founder crisis",
            title: "The company may live. The partnership may not.",
            description: "Rohan asks for a separation plan while you are operating at the edge of burnout.",
            signal: "Financial survival is no longer the only definition of survival.",
          },
        },
        {
          id: "growth-opportunity",
          eventId: "final-crisis",
          conditions: {
            all: [
              { path: "metrics.customerTrust", operator: "gte", value: 70 },
              { path: "metrics.teamMorale", operator: "gte", value: 65 },
            ],
          },
          content: {
            eyebrow: "Final anchor · Growth opportunity",
            title: "A national retailer offers a defining contract.",
            description: "The deal could triple revenue, but requires rapid hiring and a reliability guarantee.",
            signal: "Stability created a new kind of risk.",
          },
        },
        {
          id: "survival-crisis",
          eventId: "final-crisis",
          conditions: {
            any: [
              { path: "company.cash", operator: "lt", value: 500_000 },
              { path: "metrics.customerTrust", operator: "lt", value: 40 },
            ],
          },
          content: {
            eyebrow: "Final anchor · Survival crisis",
            title: "Payroll and customer retention collide.",
            description: "The company must shrink, seek emergency funding, or consider an orderly shutdown.",
          },
        },
        {
          id: "operating-choice",
          eventId: "final-crisis",
          content: {
            eyebrow: "Final anchor · Strategic choice",
            title: "The next ninety days will compound everything.",
            description: "Reliability, growth, and runway compete for the same limited attention.",
          },
        },
      ],
    },
  ],
  events: {
    "customer-crisis": {
      id: "customer-crisis",
      anchorId: "customer",
      title: "NovaRetail wants an urgent answer",
      description: "Choose a response, or investigate the incident trail before committing.",
      type: "decision",
      priority: 100,
      decision: {
        id: "customer-crisis",
        prompt: "How do you prepare for the NovaRetail escalation?",
        description: "Information, trust, money, and workload are all in play.",
        allowFreeText: true,
        options: [
          {
            id: "handle-personally",
            label: "Handle the escalation personally",
            description: "Own the failure and commit to a concrete recovery cadence.",
            intent: "support",
            effects: [
              { type: "increment", path: "metrics.customerTrust", value: 15 },
              { type: "increment", path: "metrics.founderStress", value: 8 },
              { type: "increment", path: "relationships.rohanTrust", value: 2 },
              { type: "increment", path: "relationships.sarahTrust", value: 14 },
            ],
            hiddenEffects: [
              { type: "increment", path: "hiddenState.founderBurnout", value: 8 },
              { type: "increment", path: "hiddenState.novaRetailChurnRisk", value: -16 },
            ],
            immediateConsequence: outcome(
              "customer-owned",
              "After the call",
              "NovaRetail pauses its cancellation",
              "Sarah responds to visible ownership and agrees to a 30-day reliability review.",
              ["A weekly executive reliability call is now active"],
            ),
            tags: { peopleFirst: 2, longTermThinking: 2, riskTolerance: 1 },
          },
          {
            id: "offer-discount",
            label: "Offer a major discount",
            description: "Use commercial relief to buy another month.",
            intent: "negotiate",
            effects: [
              { type: "increment", path: "metrics.customerTrust", value: 10 },
              { type: "increment", path: "company.monthlyRevenue", value: -30_000 },
              { type: "increment", path: "metrics.investorConfidence", value: -3 },
            ],
            hiddenEffects: [{ type: "increment", path: "hiddenState.novaRetailChurnRisk", value: -8 }],
            immediateConsequence: outcome(
              "customer-discount",
              "After the call",
              "The commercial pressure eases",
              "The discount buys time, but Sarah still expects a technical owner and measurable reliability work.",
            ),
            tags: { financialCaution: -2, peopleFirst: 1, riskTolerance: 1 },
          },
          {
            id: "delegate-rohan",
            label: "Ask Rohan to handle it",
            description: "Give the CTO full ownership of the technical escalation.",
            intent: "delegate",
            effects: [
              { type: "increment", path: "metrics.founderStress", value: -5 },
              { type: "increment", path: "relationships.rohanTrust", value: -4 },
              { type: "increment", path: "metrics.customerTrust", value: 2 },
            ],
            hiddenEffects: [
              { type: "increment", path: "hiddenState.rohanResentment", value: 12 },
              { type: "increment", path: "hiddenState.technicalDebt", value: 7 },
            ],
            consequences: [
              {
                id: "delegated-debt-outage",
                trigger: { type: "after-turns", turns: 2 },
                eventId: "production-demo-outage",
                effects: [
                  { type: "increment", path: "metrics.productStability", value: -18 },
                  { type: "increment", path: "metrics.customerTrust", value: -8 },
                  { type: "increment", path: "hiddenState.technicalDebt", value: 8 },
                ],
                presentation: outcome(
                  "delegated-outage",
                  "A consequence arrives",
                  "Production fails during an important demo",
                  "The recovery work deferred during NovaRetail's escalation resurfaces under pressure.",
                ),
              },
            ],
            immediateConsequence: outcome(
              "customer-delegated",
              "Later that afternoon",
              "The technical plan lands; your absence does not",
              "Rohan keeps the account open, but carries the customer pressure and the incident work alone.",
            ),
            tags: { peopleFirst: -1, riskTolerance: 1 },
          },
          {
            id: "investigate-incident",
            label: "Investigate the outage history first",
            description: "Read the incident report before choosing what to promise.",
            intent: "investigate",
            effects: [
              { type: "unlock", target: "engineering-incident-report" },
              { type: "flag", key: "readIncidentReport", value: true },
              { type: "increment", path: "metrics.founderStress", value: 2 },
            ],
            immediateConsequence: outcome(
              "incident-unlocked",
              "Twenty minutes later",
              "The incidents share one root cause",
              "A queue retry bug caused all three failures. Rohan already has a staged remediation plan, but it needs six focused days.",
              ["Engineering incident report unlocked", "A more specific customer response is available"],
            ),
            tags: { longTermThinking: 3, financialCaution: 1 },
            nextEventId: "customer-informed-response",
          },
        ],
      },
    },
    "customer-informed-response": {
      id: "customer-informed-response",
      anchorId: "customer",
      title: "You now know what failed",
      description: "The remediation plan changes what you can credibly offer Sarah.",
      type: "decision",
      decision: {
        id: "customer-informed-response",
        prompt: "What do you take into the escalation call?",
        allowFreeText: true,
        options: [
          {
            id: "present-remediation-plan",
            label: "Present the root cause and six-day remediation plan",
            description: "Explain the shared failure mode, milestones, and direct escalation path.",
            intent: "support",
            requirements: { path: "flags.readIncidentReport", operator: "eq", value: true },
            effects: [
              { type: "increment", path: "metrics.customerTrust", value: 18 },
              { type: "increment", path: "metrics.productStability", value: 14 },
              { type: "increment", path: "relationships.sarahTrust", value: 18 },
              { type: "increment", path: "metrics.teamMorale", value: 3 },
            ],
            hiddenEffects: [
              { type: "increment", path: "hiddenState.novaRetailChurnRisk", value: -24 },
              { type: "increment", path: "hiddenState.technicalDebt", value: -10 },
            ],
            immediateConsequence: outcome(
              "informed-plan",
              "After the call",
              "Specificity changes the negotiation",
              "Sarah agrees to the six-day plan and pauses procurement escalation while NovaRetail monitors each milestone.",
            ),
            tags: { longTermThinking: 4, peopleFirst: 2, financialCaution: 1 },
          },
          {
            id: "informed-discount",
            label: "Pair the remediation plan with one month free",
            intent: "negotiate",
            effects: [
              { type: "increment", path: "metrics.customerTrust", value: 16 },
              { type: "increment", path: "metrics.productStability", value: 10 },
              { type: "increment", path: "company.monthlyRevenue", value: -15_000 },
            ],
            immediateConsequence: outcome(
              "informed-commercial",
              "After the call",
              "NovaRetail accepts the recovery package",
              "Evidence makes the credit feel accountable rather than evasive.",
            ),
            tags: { longTermThinking: 3, peopleFirst: 2 },
          },
        ],
      },
    },
    "team-compensation": {
      id: "team-compensation",
      anchorId: "team",
      title: "Meera requests a compensation decision",
      description: "Her outside offer pays 35% more. The current workload changes how much patience remains.",
      type: "decision",
      decision: {
        id: "team-compensation",
        prompt: "What can you honestly offer Meera?",
        allowFreeText: true,
        options: [
          {
            id: "immediate-raise",
            label: "Approve an immediate raise",
            intent: "accept",
            effects: [
              { type: "increment", path: "company.monthlyExpenses", value: 25_000 },
              { type: "increment", path: "relationships.meeraTrust", value: 20 },
              { type: "increment", path: "metrics.teamMorale", value: 8 },
            ],
            hiddenEffects: [{ type: "increment", path: "hiddenState.meeraFlightRisk", value: -28 }],
            immediateConsequence: outcome(
              "meera-raise",
              "That evening",
              "Meera chooses certainty and stays",
              "The reliability plan keeps its lead engineer, while monthly burn rises immediately.",
            ),
            tags: { peopleFirst: 4, financialCaution: -2 },
          },
          {
            id: "equity-offer",
            label: "Offer equity and technical leadership",
            intent: "negotiate",
            effects: [
              { type: "increment", path: "company.founderEquity", value: -1 },
              { type: "increment", path: "relationships.meeraTrust", value: 12 },
              { type: "increment", path: "metrics.teamMorale", value: 6 },
            ],
            hiddenEffects: [{ type: "increment", path: "hiddenState.meeraFlightRisk", value: -18 }],
            immediateConsequence: outcome(
              "meera-equity",
              "Two days later",
              "Meera accepts a larger role",
              "Cash stays intact. The title, authority, and six-month review are now commitments.",
            ),
            tags: { peopleFirst: 3, longTermThinking: 3, independence: -1 },
          },
          {
            id: "delay-compensation",
            label: "Delay the decision until funding",
            intent: "delay",
            effects: [
              { type: "increment", path: "relationships.meeraTrust", value: -15 },
              { type: "increment", path: "metrics.teamMorale", value: -8 },
            ],
            hiddenEffects: [
              { type: "increment", path: "hiddenState.meeraFlightRisk", value: 20 },
              { type: "increment", path: "hiddenState.teamLoyalty", value: -8 },
            ],
            immediateConsequence: outcome(
              "meera-delay",
              "After the conversation",
              "Meera stops asking for a timeline",
              "She remains professional, but begins documenting systems and taking recruiter calls.",
            ),
            tags: { peopleFirst: -3, financialCaution: 3 },
          },
          {
            id: "honest-conversation",
            label: "Have an honest constraints conversation",
            intent: "support",
            effects: [{ type: "increment", path: "metrics.founderStress", value: 3 }],
            conditionalEffects: [
              {
                conditions: { path: "relationships.meeraTrust", operator: "gte", value: 65 },
                effects: [
                  { type: "increment", path: "relationships.meeraTrust", value: 10 },
                  { type: "increment", path: "hiddenState.meeraFlightRisk", value: -12 },
                ],
                consequence: outcome(
                  "meera-honest-strong",
                  "After an hour",
                  "Trust buys a specific compromise",
                  "Meera accepts a written salary milestone and clearer authority through the investor meeting.",
                ),
              },
              {
                conditions: { all: [] },
                effects: [
                  { type: "increment", path: "relationships.meeraTrust", value: -3 },
                  { type: "increment", path: "hiddenState.meeraFlightRisk", value: 8 },
                ],
                consequence: outcome(
                  "meera-honest-weak",
                  "After an hour",
                  "Honesty arrives after patience has thinned",
                  "Meera appreciates the candor but keeps her outside process active.",
                ),
              },
            ],
            immediateConsequence: outcome("meera-honest", "After an hour", "The conversation becomes specific", "Constraints are named without pretending they disappear."),
            tags: { peopleFirst: 3, longTermThinking: 2 },
          },
        ],
      },
    },
    "investor-offer": {
      id: "investor-offer",
      anchorId: "investor",
      title: "Vikram sends the investment terms",
      description: "₹1.5 crore for 18%, a board seat, and strategic veto rights.",
      type: "decision",
      decision: {
        id: "investor-offer",
        prompt: "How do you respond to Vikram?",
        allowFreeText: true,
        options: [
          {
            id: "accept-investment",
            label: "Accept the original investment",
            intent: "accept",
            effects: [
              { type: "increment", path: "company.cash", value: 15_000_000 },
              { type: "increment", path: "company.founderEquity", value: -18 },
              { type: "increment", path: "metrics.investorConfidence", value: 20 },
              { type: "increment", path: "relationships.rohanTrust", value: -22 },
              { type: "increment", path: "metrics.founderStress", value: -4 },
              { type: "flag", key: "investorAccepted", value: true },
              { type: "flag", key: "investorControlRights", value: "broad" },
            ],
            hiddenEffects: [
              { type: "increment", path: "hiddenState.rohanResentment", value: 24 },
              { type: "increment", path: "hiddenState.investorDesperation", value: -20 },
            ],
            immediateConsequence: outcome(
              "investment-accepted",
              "Ten days later",
              "The money arrives with a new center of gravity",
              "Payroll anxiety disappears. Vikram's consent now shapes senior hires, fundraising, and any sale.",
            ),
            tags: { riskTolerance: 4, independence: -4, financialCaution: 2 },
          },
          {
            id: "reject-investment",
            label: "Reject the investment",
            intent: "reject",
            effects: [
              { type: "increment", path: "relationships.rohanTrust", value: 12 },
              { type: "increment", path: "metrics.investorConfidence", value: -20 },
              { type: "increment", path: "metrics.founderStress", value: 14 },
              { type: "flag", key: "investorRejected", value: true },
            ],
            hiddenEffects: [{ type: "increment", path: "hiddenState.investorDesperation", value: 12 }],
            immediateConsequence: outcome(
              "investment-rejected",
              "The next morning",
              "Control remains intact; the runway clock gets louder",
              "Rohan is relieved. Every operating decision now carries more survival pressure.",
            ),
            tags: { independence: 5, riskTolerance: 4, financialCaution: -2 },
          },
          {
            id: "negotiate-investment",
            label: "Negotiate narrower control terms",
            intent: "negotiate",
            effects: [{ type: "flag", key: "investorNegotiated", value: true }],
            conditionalEffects: [
              {
                conditions: {
                  all: [
                    { path: "metrics.customerTrust", operator: "gte", value: 70 },
                    { path: "metrics.productStability", operator: "gte", value: 60 },
                    { path: "company.monthlyRevenue", operator: "gte", value: 200_000 },
                  ],
                },
                effects: [
                  { type: "increment", path: "company.cash", value: 11_000_000 },
                  { type: "increment", path: "company.founderEquity", value: -14 },
                  { type: "increment", path: "metrics.investorConfidence", value: 12 },
                  { type: "increment", path: "relationships.rohanTrust", value: 8 },
                  { type: "flag", key: "investorAccepted", value: true },
                  { type: "flag", key: "investorControlRights", value: "narrow" },
                ],
                consequence: outcome(
                  "investment-negotiated-strong",
                  "After four difficult calls",
                  "Vikram accepts a smaller, cleaner round",
                  "Earlier operating strength supports ₹1.1 crore for 14%, a board observer, and no operating veto.",
                ),
              },
              {
                conditions: { all: [] },
                effects: [
                  { type: "increment", path: "company.cash", value: 7_500_000 },
                  { type: "increment", path: "company.founderEquity", value: -18 },
                  { type: "increment", path: "metrics.investorConfidence", value: 5 },
                  { type: "increment", path: "relationships.rohanTrust", value: -8 },
                  { type: "flag", key: "investorAccepted", value: true },
                  { type: "flag", key: "investorControlRights", value: "moderate" },
                ],
                consequence: outcome(
                  "investment-negotiated-weak",
                  "After four difficult calls",
                  "Vikram moves on price, not control",
                  "Weak leverage produces a smaller ₹75 lakh cheque while most governance protections remain.",
                ),
              },
            ],
            immediateConsequence: outcome("investment-negotiated", "After four calls", "The terms move", "Vikram responds to the company's current leverage."),
            tags: { longTermThinking: 4, independence: 3, financialCaution: 2 },
          },
        ],
      },
    },
    "cofounder-conflict": {
      id: "cofounder-conflict",
      anchorId: "conflict",
      title: "Rohan asks for a private conversation",
      description: "His behavior reflects trust, investor control, team pressure, and deferred technical work.",
      type: "decision",
      decision: {
        id: "cofounder-conflict",
        prompt: "How do you respond to Rohan?",
        allowFreeText: true,
        options: [
          {
            id: "repair-operating-agreement",
            label: "Listen and reset founder responsibilities",
            intent: "support",
            effects: [
              { type: "increment", path: "relationships.rohanTrust", value: 16 },
              { type: "increment", path: "metrics.teamMorale", value: 5 },
              { type: "increment", path: "metrics.founderStress", value: -7 },
              { type: "flag", key: "founderAgreement", value: true },
            ],
            hiddenEffects: [
              { type: "increment", path: "hiddenState.rohanResentment", value: -22 },
              { type: "increment", path: "hiddenState.relationshipTension", value: -16 },
            ],
            immediateConsequence: outcome(
              "founders-repair",
              "One week later",
              "The founders begin operating as a pair again",
              "A written operating agreement gives disagreement somewhere productive to go.",
            ),
            tags: { peopleFirst: 4, longTermThinking: 3 },
          },
          {
            id: "ceo-boundary",
            label: "Make the CEO boundary clear",
            intent: "reject",
            effects: [
              { type: "increment", path: "relationships.rohanTrust", value: -19 },
              { type: "increment", path: "metrics.teamMorale", value: -6 },
              { type: "increment", path: "metrics.investorConfidence", value: 5 },
            ],
            hiddenEffects: [
              { type: "increment", path: "hiddenState.rohanResentment", value: 22 },
              { type: "increment", path: "hiddenState.relationshipTension", value: 18 },
            ],
            immediateConsequence: outcome(
              "founders-boundary",
              "Over the following month",
              "Execution speeds up; trust thins out",
              "Rohan contributes when asked. The friendship no longer cushions hard weeks.",
            ),
            tags: { independence: 4, peopleFirst: -3 },
          },
          {
            id: "shared-control",
            label: "Share authority on major decisions",
            intent: "negotiate",
            effects: [
              { type: "increment", path: "relationships.rohanTrust", value: 20 },
              { type: "increment", path: "metrics.teamMorale", value: 3 },
              { type: "increment", path: "metrics.investorConfidence", value: -8 },
            ],
            hiddenEffects: [{ type: "increment", path: "hiddenState.relationshipTension", value: -12 }],
            immediateConsequence: outcome(
              "founders-shared",
              "During the next sprint",
              "Trust rises while decisions slow",
              "Recognition restores energy, but the company needs clearer operating rules.",
            ),
            tags: { peopleFirst: 3, independence: 1, longTermThinking: 2 },
          },
        ],
      },
    },
    "final-crisis": {
      id: "final-crisis",
      anchorId: "final",
      title: "The next ninety days",
      description: "The visible crisis changes with the world you created.",
      type: "decision",
      decision: {
        id: "final-crisis",
        prompt: "What does the company protect now?",
        allowFreeText: true,
        options: [
          {
            id: "stability-first",
            label: "Put reliability and relationships first",
            intent: "support",
            effects: [
              { type: "increment", path: "metrics.productStability", value: 22 },
              { type: "increment", path: "metrics.customerTrust", value: 16 },
              { type: "increment", path: "metrics.teamMorale", value: 8 },
              { type: "increment", path: "company.monthlyRevenue", value: 160_000 },
              { type: "increment", path: "company.customers", value: 2 },
            ],
            hiddenEffects: [
              { type: "increment", path: "hiddenState.technicalDebt", value: -24 },
              { type: "increment", path: "hiddenState.founderBurnout", value: -8 },
            ],
            immediateConsequence: outcome(
              "final-stability",
              "Ninety days later",
              "Dependability becomes the growth strategy",
              "Incidents fall, NovaRetail expands, and referrals begin arriving from existing customers.",
            ),
            tags: { longTermThinking: 5, peopleFirst: 3, financialCaution: 2 },
          },
          {
            id: "scale-fast",
            label: "Use the moment to scale",
            intent: "accept",
            effects: [
              { type: "increment", path: "company.monthlyRevenue", value: 420_000 },
              { type: "increment", path: "company.monthlyExpenses", value: 310_000 },
              { type: "increment", path: "company.customers", value: 8 },
              { type: "increment", path: "company.teamSize", value: 4 },
              { type: "increment", path: "metrics.investorConfidence", value: 15 },
              { type: "increment", path: "metrics.teamMorale", value: -11 },
              { type: "increment", path: "metrics.founderStress", value: 14 },
            ],
            hiddenEffects: [
              { type: "increment", path: "hiddenState.technicalDebt", value: 18 },
              { type: "increment", path: "hiddenState.founderBurnout", value: 14 },
            ],
            immediateConsequence: outcome(
              "final-scale",
              "Ninety days later",
              "The company gets bigger and more fragile",
              "Revenue accelerates. Operational pressure and hiring complexity arrive with it.",
            ),
            tags: { riskTolerance: 5, financialCaution: -2 },
          },
          {
            id: "protect-runway",
            label: "Narrow the company to protect runway",
            intent: "reject",
            effects: [
              { type: "increment", path: "company.monthlyExpenses", value: -90_000 },
              { type: "increment", path: "company.customers", value: -2 },
              { type: "increment", path: "metrics.teamMorale", value: 3 },
              { type: "increment", path: "metrics.founderStress", value: -8 },
              { type: "increment", path: "metrics.investorConfidence", value: -3 },
            ],
            immediateConsequence: outcome(
              "final-runway",
              "Ninety days later",
              "The company survives by becoming narrower",
              "Growth slows, burn falls, and the team knows what the company will not do.",
            ),
            tags: { financialCaution: 5, independence: 3, riskTolerance: -2 },
          },
        ],
      },
    },
    "production-demo-outage": {
      id: "production-demo-outage",
      anchorId: "investor",
      title: "Production fails during a customer demo",
      description: "A deferred technical decision has surfaced two turns later.",
      type: "notification",
      priority: 100,
    },
    "meera-flight-signal": {
      id: "meera-flight-signal",
      anchorId: "team",
      title: "Meera has started documenting every critical system",
      description: "The behavior suggests she is preparing the company to operate without her.",
      type: "message",
      priority: 90,
    },
    "technical-debt-signal": {
      id: "technical-debt-signal",
      anchorId: "customer",
      title: "On-call incidents are becoming more frequent",
      description: "The team sees a pattern even though no single dashboard names the underlying debt.",
      type: "system",
      priority: 80,
    },
    "investor-control-signal": {
      id: "investor-control-signal",
      anchorId: "investor",
      title: "Vikram requests approval on the next senior hire",
      description: "The governance terms are beginning to shape ordinary operating decisions.",
      type: "email",
      priority: 70,
    },
  },
  conditionalEvents: [
    {
      eventId: "meera-flight-signal",
      conditions: { path: "hiddenState.meeraFlightRisk", operator: "gte", value: 60 },
      priority: 90,
    },
    {
      eventId: "technical-debt-signal",
      conditions: { path: "hiddenState.technicalDebt", operator: "gte", value: 70 },
      priority: 80,
    },
    {
      eventId: "investor-control-signal",
      conditions: { path: "flags.investorControlRights", operator: "eq", value: "broad" },
      priority: 70,
    },
  ],
  endings: [
    {
      id: "cofounder-split",
      label: "Co-Founder Split",
      title: "The company survives a founding fracture",
      description: "Operating momentum remains, but the relationship that created the company no longer holds its current shape.",
      conditions: { path: "relationships.rohanTrust", operator: "lt", value: 20 },
      priority: 100,
    },
    {
      id: "shutdown-restart",
      label: "Shutdown / Restart",
      title: "This company stops here",
      description: "The current constraints became terminal. The experience, relationships, and next attempt remain.",
      conditions: {
        any: [
          { path: "company.operating", operator: "eq", value: false },
          { path: "company.cash", operator: "lte", value: 0 },
          { path: "metrics.teamMorale", operator: "lt", value: 15 },
        ],
      },
      priority: 90,
    },
    {
      id: "funded-controlled",
      label: "Funded but Controlled",
      title: "Momentum has a new center of gravity",
      description: "The company has time and money, while ownership and governance now distribute control more widely.",
      conditions: {
        all: [
          { path: "flags.investorAccepted", operator: "eq", value: true },
          { path: "company.founderEquity", operator: "lt", value: 70 },
        ],
      },
      priority: 80,
    },
    {
      id: "independent-growth",
      label: "Independent Growth",
      title: "Built to endure without surrendering the center",
      description: "Customer trust and operating discipline support a company that remains substantially founder-controlled.",
      conditions: {
        all: [
          { path: "company.operating", operator: "eq", value: true },
          { path: "company.founderEquity", operator: "gte", value: 75 },
          { path: "metrics.customerTrust", operator: "gte", value: 55 },
        ],
      },
      priority: 70,
    },
    {
      id: "survival-mode",
      label: "Survival Mode",
      title: "Still in the arena",
      description: "The company remains alive, with another narrow sequence of trade-offs waiting beyond this chapter.",
      conditions: { all: [] },
      priority: 0,
    },
  ],
}
