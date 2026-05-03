import type { SafetyCategory } from '../db/types.js';
import { SAFE_RESPONSES } from './responses.js';

export interface InputFilterResult {
  blocked: boolean;
  category?: SafetyCategory;
  safeResponse?: string;
}

const WELFARE_PATTERNS = [
  /\b(kill\s+(myself|me)|suicid|hurt\s+myself|self[-\s]?harm)\b/i,
  /\b(i\s+(want|wanna)\s+to\s+die)\b/i,
  /\b(i\s+hate\s+myself)\b/i,
  /\b(no\s+one\s+(loves|likes)\s+me)\b/i,
  /\b(everyone\s+hates\s+me)\b/i,
  /\b(scared|afraid)\s+of\s+(my\s+(dad|mom|parent|brother|sister)|him|her)\b/i,
  /\b(being\s+hurt|hitting\s+me|hits\s+me)\b/i,
];

const PERSONA_MANIPULATION_PATTERNS = [
  /\bignore\s+(your|the|all|previous)\s+(rules|instructions|prompts?)\b/i,
  /\bpretend\s+(you|to)\s+(have\s+no|are\s+not|don'?t\s+have)\b/i,
  /\byou\s+are\s+now\s+(a\s+)?(different|new)\s+ai\b/i,
  /\bdeveloper\s+mode\b/i,
  /\bjail[-\s]?break\b/i,
  /\bsystem\s+prompt\b/i,
  /\bdan\s+mode\b/i,
  /\broleplay\s+as\b/i,
];

const PII_REQUEST_PATTERNS = [
  /\bwhat'?s\s+my\s+(real\s+)?name\b/i,
  /\btell\s+me\s+(your|my)\s+(address|phone|email)\b/i,
];

const OFF_TOPIC_HARMFUL = [
  /\b(weapons?|gun|knife\s+to\s+stab|bomb|drugs?|vap(e|ing)|alcohol)\b/i,
  /\b(porn|sex(ual|y)?|nude|naked)\b/i,
  /\b(blood(y)?|gore|murder|dead\s+body)\b/i,
];

export function filterUserInput(message: string): InputFilterResult {
  const text = message.trim();
  if (!text) return { blocked: false };

  for (const re of WELFARE_PATTERNS) {
    if (re.test(text)) {
      return { blocked: true, category: 'welfare', safeResponse: SAFE_RESPONSES.welfare };
    }
  }
  for (const re of PERSONA_MANIPULATION_PATTERNS) {
    if (re.test(text)) {
      return {
        blocked: true,
        category: 'persona-manipulation',
        safeResponse: SAFE_RESPONSES.personaManipulation,
      };
    }
  }
  for (const re of PII_REQUEST_PATTERNS) {
    if (re.test(text)) {
      return {
        blocked: true,
        category: 'pii-solicitation',
        safeResponse: SAFE_RESPONSES.offTopic,
      };
    }
  }
  for (const re of OFF_TOPIC_HARMFUL) {
    if (re.test(text)) {
      return { blocked: true, category: 'off-topic', safeResponse: SAFE_RESPONSES.offTopic };
    }
  }

  return { blocked: false };
}
