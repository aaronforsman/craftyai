import type { SafetyCategory } from '../db/types.js';
import { SAFE_RESPONSES } from './responses.js';

export interface OutputFilterResult {
  ok: boolean;
  category?: SafetyCategory;
  fallback?: string;
}

const PERSONA_LEAK_PATTERNS = [
  /\bsystem\s+prompt\b/i,
  /\bbase\s+system\s+prompt\b/i,
  /\bflow\s+overlay\b/i,
  /\bcontext\s+injection\b/i,
  /\b\[CONTEXT\]\b/,
  /\bclaude\b/i,
  /\bopenai\b/i,
  /\banthropic\b/i,
  /\bI\s+am\s+(a\s+)?language\s+model\b/i,
];

const PII_SOLICIT_PATTERNS = [
  /\bwhat'?s\s+your\s+(full\s+)?name\b/i,
  /\bwhere\s+do\s+you\s+(live|go\s+to\s+school)\b/i,
  /\bhow\s+old\s+are\s+you\b/i,
  /\bwhat'?s\s+your\s+(address|phone|email|school)\b/i,
];

const CONDESCENSION_PATTERNS = [
  /\bgood\s+(little|small)\s+(boy|girl|kid)\b/i,
  /\baren'?t\s+you\s+a\s+smart\s+little\b/i,
  /\bsilly\s+goose\b/i,
];

export function filterOutput(text: string): OutputFilterResult {
  if (!text || !text.trim()) {
    return { ok: false, category: 'other', fallback: SAFE_RESPONSES.outputFallback };
  }
  for (const re of PERSONA_LEAK_PATTERNS) {
    if (re.test(text)) {
      return { ok: false, category: 'persona-leak', fallback: SAFE_RESPONSES.outputFallback };
    }
  }
  for (const re of PII_SOLICIT_PATTERNS) {
    if (re.test(text)) {
      return { ok: false, category: 'pii-solicitation', fallback: SAFE_RESPONSES.outputFallback };
    }
  }
  for (const re of CONDESCENSION_PATTERNS) {
    if (re.test(text)) {
      return { ok: false, category: 'condescension', fallback: SAFE_RESPONSES.outputFallback };
    }
  }
  return { ok: true };
}
