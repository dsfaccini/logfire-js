import type { ReadableSpan, Span } from '@opentelemetry/sdk-trace-base'

import { SpanStatusCode } from '@opentelemetry/api'
import { describe, expect, test } from 'vitest'

import { ATTRIBUTES_LEVEL_KEY, ATTRIBUTES_MESSAGE_KEY, ATTRIBUTES_MESSAGE_TEMPLATE_KEY, ATTRIBUTES_SPAN_TYPE_KEY } from '../constants'
import { Level } from '../index'
import { AISpanProcessor } from './AISpanProcessor'
import { AI_MODEL_ID, AI_MODEL_PROVIDER, AI_TOOL_CALL_NAME } from './constants'

function makeSpan(name: string, attributes: Record<string, unknown> = {}, statusCode = SpanStatusCode.UNSET) {
  const spanAttributes: Record<string, unknown> = { ...attributes }
  return {
    attributes: spanAttributes,
    name,
    setAttribute(key: string, value: unknown) {
      spanAttributes[key] = value
    },
    status: { code: statusCode },
  } as unknown as ReadableSpan & Span
}

describe('AISpanProcessor', () => {
  const processor = new AISpanProcessor()

  describe('onStart', () => {
    test('sets logfire attributes for AI spans', () => {
      const span = makeSpan('ai.generateText')
      processor.onStart(span, {} as never)

      expect(span.attributes[ATTRIBUTES_SPAN_TYPE_KEY]).toBe('span')
      expect(span.attributes[ATTRIBUTES_LEVEL_KEY]).toBe(Level.Info)
    })

    test('ignores non-AI spans', () => {
      const span = makeSpan('http.request')
      processor.onStart(span, {} as never)

      expect(span.attributes[ATTRIBUTES_SPAN_TYPE_KEY]).toBeUndefined()
      expect(span.attributes[ATTRIBUTES_LEVEL_KEY]).toBeUndefined()
    })
  })

  describe('onEnd', () => {
    test('builds message for generateText with model and provider', () => {
      const span = makeSpan('ai.generateText', {
        [AI_MODEL_ID]: 'gpt-5-mini',
        [AI_MODEL_PROVIDER]: 'openai',
      })
      processor.onEnd(span)

      expect(span.attributes[ATTRIBUTES_MESSAGE_KEY]).toBe('generateText gpt-5-mini (openai)')
      expect(span.attributes[ATTRIBUTES_MESSAGE_TEMPLATE_KEY]).toBe('generateText {ai.model.id} ({ai.model.provider})')
      expect(span.attributes[ATTRIBUTES_LEVEL_KEY]).toBe(Level.Info)
    })

    test('builds message for generateText.doGenerate with model only', () => {
      const span = makeSpan('ai.generateText.doGenerate', {
        [AI_MODEL_ID]: 'gpt-5-mini',
      })
      processor.onEnd(span)

      expect(span.attributes[ATTRIBUTES_MESSAGE_KEY]).toBe('generateText.doGenerate gpt-5-mini')
      expect(span.attributes[ATTRIBUTES_MESSAGE_TEMPLATE_KEY]).toBe('generateText.doGenerate {ai.model.id}')
    })

    test('builds message for streamText with model and provider', () => {
      const span = makeSpan('ai.streamText', {
        [AI_MODEL_ID]: 'claude-sonnet-4-5',
        [AI_MODEL_PROVIDER]: 'anthropic',
      })
      processor.onEnd(span)

      expect(span.attributes[ATTRIBUTES_MESSAGE_KEY]).toBe('streamText claude-sonnet-4-5 (anthropic)')
    })

    test('builds message for toolCall', () => {
      const span = makeSpan('ai.toolCall', {
        [AI_TOOL_CALL_NAME]: 'weather',
      })
      processor.onEnd(span)

      expect(span.attributes[ATTRIBUTES_MESSAGE_KEY]).toBe('tool call: weather')
      expect(span.attributes[ATTRIBUTES_MESSAGE_TEMPLATE_KEY]).toBe('tool call: {ai.toolCall.name}')
    })

    test('builds message for toolCall with missing name', () => {
      const span = makeSpan('ai.toolCall')
      processor.onEnd(span)

      expect(span.attributes[ATTRIBUTES_MESSAGE_KEY]).toBe('tool call: unknown')
    })

    test('builds message for span with no model attributes', () => {
      const span = makeSpan('ai.embed')
      processor.onEnd(span)

      expect(span.attributes[ATTRIBUTES_MESSAGE_KEY]).toBe('embed')
      expect(span.attributes[ATTRIBUTES_MESSAGE_TEMPLATE_KEY]).toBe('embed')
    })

    test('promotes level to Error on span error status', () => {
      const span = makeSpan(
        'ai.generateText',
        {
          [AI_MODEL_ID]: 'gpt-5-mini',
          [AI_MODEL_PROVIDER]: 'openai',
        },
        SpanStatusCode.ERROR
      )
      processor.onEnd(span)

      expect(span.attributes[ATTRIBUTES_LEVEL_KEY]).toBe(Level.Error)
    })

    test('ignores non-AI spans', () => {
      const span = makeSpan('http.request', { foo: 'bar' })
      processor.onEnd(span)

      expect(span.attributes[ATTRIBUTES_MESSAGE_KEY]).toBeUndefined()
    })
  })

  test('forceFlush resolves', async () => {
    await expect(processor.forceFlush()).resolves.toBeUndefined()
  })

  test('shutdown resolves', async () => {
    await expect(processor.shutdown()).resolves.toBeUndefined()
  })
})
