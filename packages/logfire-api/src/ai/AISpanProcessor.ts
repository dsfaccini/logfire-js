import type { ReadableSpan, Span, SpanProcessor } from '@opentelemetry/sdk-trace-base'

import { SpanStatusCode } from '@opentelemetry/api'

import { ATTRIBUTES_LEVEL_KEY, ATTRIBUTES_MESSAGE_KEY, ATTRIBUTES_MESSAGE_TEMPLATE_KEY, ATTRIBUTES_SPAN_TYPE_KEY } from '../constants'
import { Level } from '../index'
import { AI_MODEL_ID, AI_MODEL_PROVIDER, AI_SPAN_PREFIX, AI_TOOL_CALL, AI_TOOL_CALL_NAME } from './constants'

function buildMessage(span: ReadableSpan) {
  const name = span.name
  const modelId = span.attributes[AI_MODEL_ID]
  const provider = span.attributes[AI_MODEL_PROVIDER]

  if (name === AI_TOOL_CALL) {
    const toolName = String(span.attributes[AI_TOOL_CALL_NAME] ?? 'unknown')
    return `tool call: ${toolName}`
  }

  const shortName = name.slice(AI_SPAN_PREFIX.length)

  if (modelId && provider) {
    return `${shortName} ${String(modelId)} (${String(provider)})`
  }
  if (modelId) {
    return `${shortName} ${String(modelId)}`
  }
  return shortName
}

function buildMessageTemplate(span: ReadableSpan) {
  const name = span.name

  if (name === AI_TOOL_CALL) {
    return `tool call: {${AI_TOOL_CALL_NAME}}`
  }

  const shortName = name.slice(AI_SPAN_PREFIX.length)
  const hasModelId = AI_MODEL_ID in span.attributes
  const hasProvider = AI_MODEL_PROVIDER in span.attributes

  if (hasModelId && hasProvider) {
    return `${shortName} {${AI_MODEL_ID}} ({${AI_MODEL_PROVIDER}})`
  }
  if (hasModelId) {
    return `${shortName} {${AI_MODEL_ID}}`
  }
  return shortName
}

export class AISpanProcessor implements SpanProcessor {
  forceFlush() {
    return Promise.resolve()
  }

  onEnd(span: ReadableSpan) {
    if (!span.name.startsWith(AI_SPAN_PREFIX)) {
      return
    }

    const level = span.status.code === SpanStatusCode.ERROR ? Level.Error : Level.Info
    const msg = buildMessage(span)
    const msgTemplate = buildMessageTemplate(span)

    // ReadableSpan.attributes is typed as readonly, but the underlying object is mutable.
    // This is the same pattern used in the browser LogfireSpanProcessor.
    const attrs = span.attributes as Record<string, unknown>
    attrs[ATTRIBUTES_MESSAGE_KEY] = msg
    attrs[ATTRIBUTES_MESSAGE_TEMPLATE_KEY] = msgTemplate
    attrs[ATTRIBUTES_LEVEL_KEY] = level
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onStart(span: Span, _parentContext: unknown) {
    if (!span.name.startsWith(AI_SPAN_PREFIX)) {
      return
    }
    span.setAttribute(ATTRIBUTES_SPAN_TYPE_KEY, 'span')
    span.setAttribute(ATTRIBUTES_LEVEL_KEY, Level.Info)
  }

  shutdown() {
    return Promise.resolve()
  }
}
