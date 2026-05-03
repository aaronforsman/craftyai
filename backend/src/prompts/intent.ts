import type { FlowOrigin } from '../db/types.js';

export const INTENT_CLASSIFIER_PROMPT = `Classify the following message from a child user of a craft app into one of these intents:

- SUPPLY_INVENTORY: they are listing or describing supplies they have
- PICK_A_PROJECT: they name a specific thing they want to make
- CRAFT_TYPE: they name a craft medium or technique
- IDEA_OR_MOOD: they describe a vibe, theme, feeling, or abstract concept
- MID_PROJECT_RESCUE: they are stuck, ran out of a material, or something went wrong
- RE_ENGAGEMENT: they are returning and referencing or asking about a past project
- UNCLEAR: none of the above applies

Return ONLY the intent label. No explanation.`;

const INTENTS = new Set<FlowOrigin>([
  'SUPPLY_INVENTORY',
  'PICK_A_PROJECT',
  'CRAFT_TYPE',
  'IDEA_OR_MOOD',
  'MID_PROJECT_RESCUE',
  'RE_ENGAGEMENT',
  'UNCLEAR',
]);

export function parseIntent(raw: string): FlowOrigin {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z_]/g, '');
  if (INTENTS.has(cleaned as FlowOrigin)) return cleaned as FlowOrigin;
  return 'UNCLEAR';
}
