import { AIError, AIValidationError } from "@/lib/ai/errors"
import { recordAIMetric } from "@/lib/ai/metrics"
import type { AIProvider, AIResult, StructuredAIRequest, TextAIRequest } from "@/types/ai"

export interface OpenAIProviderConfig {
  apiKey: string
  fastModel: string
  reasoningModel: string
  timeoutMs?: number
}

type Fetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

interface ResponsesPayload {
  output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>
  output_text?: string
  usage?: { input_tokens?: number; output_tokens?: number; total_tokens?: number }
}

function outputText(payload: ResponsesPayload): string {
  if (payload.output_text) return payload.output_text
  return (
    payload.output
      ?.flatMap((item) => item.content ?? [])
      .find((content) => content.type === "output_text" && typeof content.text === "string")?.text ?? ""
  )
}

function omitNulls(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(omitNulls)
  if (!value || typeof value !== "object") return value
  return Object.fromEntries(
    Object.entries(value).filter(([, item]) => item !== null).map(([key, item]) => [key, omitNulls(item)]),
  )
}

export class OpenAIProvider implements AIProvider {
  readonly name = "openai"

  constructor(
    private readonly config: OpenAIProviderConfig,
    private readonly fetcher: Fetcher = fetch,
  ) {}

  private model(modelClass: "fast" | "reasoning"): string {
    return modelClass === "reasoning" ? this.config.reasoningModel : this.config.fastModel
  }

  private async request(request: TextAIRequest, text?: Record<string, unknown>): Promise<AIResult<string>> {
    const model = this.model(request.modelClass)
    const started = performance.now()
    const timeout = AbortSignal.timeout(this.config.timeoutMs ?? 12_000)
    const signal = request.signal ? AbortSignal.any([request.signal, timeout]) : timeout
    try {
      const response = await this.fetcher("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { Authorization: `Bearer ${this.config.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          instructions: request.system,
          input: request.user,
          max_output_tokens: request.maxOutputTokens,
          ...(text ? { text } : {}),
        }),
        signal,
      })
      if (!response.ok) {
        throw new AIError(
          `AI provider request failed with status ${response.status}`,
          response.status === 429 ? "AI_RATE_LIMITED" : "AI_PROVIDER_ERROR",
          502,
          response.status === 429 || response.status >= 500,
        )
      }
      const payload = (await response.json()) as ResponsesPayload
      const data = outputText(payload)
      if (!data.trim()) throw new AIValidationError("The AI provider returned an empty response")
      const metrics = {
        requestType: request.requestType,
        model,
        latencyMs: Math.round(performance.now() - started),
        success: true,
        tokens: {
          input: payload.usage?.input_tokens,
          output: payload.usage?.output_tokens,
          total: payload.usage?.total_tokens,
        },
      }
      recordAIMetric(metrics)
      return { data, metrics }
    } catch (error) {
      const known = error instanceof AIError ? error : new AIError("AI provider timed out or was unavailable", "AI_UNAVAILABLE", 503, true)
      recordAIMetric({
        requestType: request.requestType,
        model,
        latencyMs: Math.round(performance.now() - started),
        success: false,
        errorCode: known.code,
      })
      throw known
    }
  }

  async generateStructured<T>(request: StructuredAIRequest<T>): Promise<AIResult<T>> {
    const response = await this.request(request, {
      format: {
        type: "json_schema",
        name: `lifeshift_${request.requestType.replaceAll(/[^a-zA-Z0-9_-]/g, "_")}`,
        strict: true,
        schema: request.jsonSchema,
      },
    })
    let raw: unknown
    try {
      raw = JSON.parse(response.data)
    } catch {
      throw new AIValidationError("The AI provider returned malformed JSON")
    }
    const parsed = request.schema.safeParse(omitNulls(raw))
    if (!parsed.success) throw new AIValidationError()
    return { data: parsed.data, metrics: response.metrics }
  }

  generateText(request: TextAIRequest): Promise<AIResult<string>> {
    return this.request(request)
  }
}
