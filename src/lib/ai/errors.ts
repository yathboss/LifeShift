export class AIError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode = 500,
    public readonly retriable = false,
  ) {
    super(message)
    this.name = "AIError"
    Object.setPrototypeOf(this, new.target.prototype)
  }
}

export class AIValidationError extends AIError {
  constructor(message = "The AI response did not match the required structure") {
    super(message, "AI_INVALID_RESPONSE", 502, true)
  }
}

export class AIConfigurationError extends AIError {
  constructor(message = "AI provider is not configured") {
    super(message, "AI_NOT_CONFIGURED", 503, false)
  }
}
