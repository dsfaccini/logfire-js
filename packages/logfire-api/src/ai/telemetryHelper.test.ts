import { describe, expect, test } from 'vitest'

import { logfireTelemetry } from './telemetryHelper'

describe('logfireTelemetry', () => {
  test('returns isEnabled true with no options', () => {
    expect(logfireTelemetry()).toEqual({ isEnabled: true })
  })

  test('passes through all options', () => {
    const result = logfireTelemetry({
      functionId: 'my-function',
      metadata: { key: 'value' },
      recordInputs: false,
      recordOutputs: true,
    })

    expect(result).toEqual({
      functionId: 'my-function',
      isEnabled: true,
      metadata: { key: 'value' },
      recordInputs: false,
      recordOutputs: true,
    })
  })

  test('isEnabled is always true even with empty options', () => {
    expect(logfireTelemetry({})).toEqual({ isEnabled: true })
  })

  test('passes through partial options', () => {
    const result = logfireTelemetry({ functionId: 'test' })

    expect(result).toEqual({ functionId: 'test', isEnabled: true })
  })
})
