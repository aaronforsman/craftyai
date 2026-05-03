import type {
  CompleteOpts,
  CompleteResult,
  LLM,
  StreamEvent,
  StreamOpts,
} from './types.js';

/**
 * A deterministic, no-network LLM used when ANTHROPIC_API_KEY is not set.
 * It produces friendly placeholder text so the rest of the system can be
 * exercised end-to-end without external dependencies.
 */
export function createMockLLM(): LLM {
  const reply = (last: string): string => {
    const lower = last.toLowerCase();
    if (lower.includes('stuck') || lower.includes("don't have") || lower.includes('not working')) {
      return "Oh that happens all the time — totally fixable! Tell me what's not working?";
    }
    if (lower.includes('hi') || lower.includes('hey') || lower.length < 6) {
      return "Hey! What kind of craft stuff do you have around today?";
    }
    return `Cool — ${last.slice(0, 40)}... Want me to suggest a project that uses what you have?`;
  };

  const stream = async function* (opts: StreamOpts): AsyncIterable<StreamEvent> {
    const lastUser = [...opts.messages].reverse().find((m) => m.role === 'user');
    const last =
      typeof lastUser?.content === 'string'
        ? lastUser.content
        : Array.isArray(lastUser?.content)
        ? lastUser!.content
            .map((b) => (b.type === 'text' ? b.text : ''))
            .join(' ')
        : '';
    const text = reply(last);
    for (const word of text.split(' ')) {
      await new Promise((r) => setTimeout(r, 25));
      yield { type: 'text', delta: word + ' ' };
    }
    yield { type: 'done', stopReason: 'end_turn' };
  };

  return {
    async classify(_systemPrompt: string, input: string): Promise<string> {
      const lower = input.toLowerCase();
      if (/\b(stuck|broke|messed|ran out|don'?t have|not working|wrong)\b/.test(lower))
        return 'MID_PROJECT_RESCUE';
      if (/\b(i have|some |i've got|cardboard|paint|yarn|paper|glue)\b/.test(lower))
        return 'SUPPLY_INVENTORY';
      if (/\b(i want to make|let's make|build a|sew a|make a)\b/.test(lower)) return 'PICK_A_PROJECT';
      if (/\b(painting|origami|knitting|drawing|embroidery|clay|sewing)\b/.test(lower))
        return 'CRAFT_TYPE';
      if (/\b(spooky|cottagecore|cool|cute|something|vibe|mood|feeling)\b/.test(lower))
        return 'IDEA_OR_MOOD';
      return 'UNCLEAR';
    },
    stream,
    async complete(opts: CompleteOpts): Promise<CompleteResult> {
      let text = '';
      for await (const ev of stream(opts)) {
        if (ev.type === 'text') text += ev.delta;
      }
      return { text: text.trim(), toolUses: [], stopReason: 'end_turn' };
    },
  };
}
