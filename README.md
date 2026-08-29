# LifeShift: Life Operating System (LifeOS)

LifeShift is an immersive, Next.js interactive-life simulation. Players enter a scenario, manage time, and make decisions through a realistic "Life Operating System" interface—including Emails, Calls, Calendar events, and Documents—rather than traditional narrative text boxes. Every action (and inaction) advances the clock and triggers immediate or delayed consequences within a robust, deterministic simulation engine.

## Features

- **Immersive Environment**: "Show, Don't Tell" gameplay. Crises appear as urgent emails, missed calls, and calendar blocks.
- **Deterministic Simulation**: A rigorous underlying engine tracks time, company metrics, relationships, and hidden states.
- **AI-Driven Characters**: Characters respond organically based on trust, morale, and current world context.
- **Realistic Applications**: Fully functional Home Dashboard, dual-pane Email Client, File Viewer, and modern Chat interface.

## Quick start

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env.local
npm run validate:setup
npm run dev
```

Open `http://localhost:3000`. The complete showcase journey is **Founder at 22**. Creator drafts and playthroughs are stored in this browser only; clearing site data removes them.

## AI modes

- `NEXT_PUBLIC_DEMO_MODE=true`: deterministic demo behavior. This always wins over live credentials and is the safest presentation setting.
- `NEXT_PUBLIC_DEMO_MODE=false` with `AI_ENABLED=false`: deterministic mock behavior for local development and tests.
- `NEXT_PUBLIC_DEMO_MODE=false` with `AI_ENABLED=true` plus `AI_API_KEY`, `AI_MODEL_FAST`, and `AI_MODEL_REASONING`: live provider behavior with timeouts, schema validation, retries, a health circuit, and deterministic fallback.

Provider secrets are server-only. Do not prefix them with `NEXT_PUBLIC_`. Runtime health is available at `GET /api/ai/health`.

## Verification & Tests

```bash
npm run validate:setup
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

## MVP boundaries

- Founder at 22 is an **Inspired Scenario**, not a verified biography.
- Decision-style summaries describe one playthrough and are not psychological assessments.
- There are no payments, marketplace, VR, or social-network features in this phase.
