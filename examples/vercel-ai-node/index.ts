import 'dotenv/config'
import './instrumentation'

import { openai } from '@ai-sdk/openai'
import { generateText } from 'ai'
import { logfireTelemetry } from 'logfire'

const { text } = await generateText({
  model: openai('gpt-5-mini'),
  prompt: 'What is love? Answer in one sentence.',
  experimental_telemetry: logfireTelemetry({ functionId: 'love-query' }),
})

console.log('Response:', text)
