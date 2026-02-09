import { AttributeValue } from '@opentelemetry/api'

export interface LogfireTelemetryOptions {
  functionId?: string
  metadata?: Record<string, AttributeValue>
  recordInputs?: boolean
  recordOutputs?: boolean
}

export function logfireTelemetry(options?: LogfireTelemetryOptions) {
  return { isEnabled: true as const, ...options }
}
