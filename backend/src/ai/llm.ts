import { config } from '../config.js';
import { log } from '../util/log.js';
import { createAnthropicLLM } from './anthropic.js';
import { createMockLLM } from './mock.js';
import type { LLM } from './types.js';

let cached: LLM | null = null;

export function getLLM(): LLM {
  if (cached) return cached;
  if (!config.anthropic.apiKey) {
    log.warn('ANTHROPIC_API_KEY not set — using mock LLM. Real responses are disabled.');
    cached = createMockLLM();
  } else {
    cached = createAnthropicLLM(config.anthropic);
  }
  return cached;
}
