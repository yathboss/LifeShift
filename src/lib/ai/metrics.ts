import type { AIMetrics } from "@/types/ai"

const MAX_METRICS = 50
const recentMetrics: AIMetrics[] = []

export function recordAIMetric(metric: AIMetrics): void {
  recentMetrics.push(metric)
  if (recentMetrics.length > MAX_METRICS) recentMetrics.splice(0, recentMetrics.length - MAX_METRICS)
  if (process.env.NODE_ENV === "development") {
    console.info("[LifeShift AI]", {
      requestType: metric.requestType,
      model: metric.model,
      latencyMs: metric.latencyMs,
      success: metric.success,
      tokens: metric.tokens?.total,
      errorCode: metric.errorCode,
    })
  }
}

export function getRecentAIMetrics(): AIMetrics[] {
  return [...recentMetrics]
}
