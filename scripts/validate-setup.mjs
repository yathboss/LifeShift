import nextEnv from "@next/env"

const { loadEnvConfig } = nextEnv

loadEnvConfig(process.cwd())

const major = Number(process.versions.node.split(".")[0])
const errors = []
const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true"
const liveRequested = process.env.AI_ENABLED === "true" && !demoMode

if (major < 20) errors.push(`Node.js 20 or newer is required; found ${process.version}.`)
if (liveRequested) {
  for (const key of ["AI_API_KEY", "AI_MODEL_FAST", "AI_MODEL_REASONING"]) {
    if (!process.env[key]) errors.push(`${key} is required when live AI is enabled.`)
  }
}

if (errors.length) {
  process.stderr.write(`LifeShift setup needs attention:\n- ${errors.join("\n- ")}\n`)
  process.exitCode = 1
} else {
  const mode = demoMode ? "deterministic demo" : liveRequested ? "live AI with automatic fallback" : "deterministic mock"
  process.stdout.write(`LifeShift setup is valid. Runtime mode: ${mode}. Node: ${process.version}.\n`)
}
