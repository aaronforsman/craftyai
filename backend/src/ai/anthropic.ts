import Anthropic from '@anthropic-ai/sdk';
import type {
  ChatMsg,
  CompleteOpts,
  CompleteResult,
  LLM,
  ModelTier,
  StreamEvent,
  StreamOpts,
  ToolUse,
} from './types.js';
import { log } from '../util/log.js';

interface AnthropicConfig {
  apiKey: string;
  modelMain: string;
  modelFast: string;
}

function pickModel(cfg: AnthropicConfig, tier: ModelTier | undefined): string {
  return tier === 'fast' ? cfg.modelFast : cfg.modelMain;
}

function toAnthropicMessages(messages: ChatMsg[]): Anthropic.MessageParam[] {
  return messages.map((m) => ({
    role: m.role,
    content: m.content as unknown as Anthropic.MessageParam['content'],
  }));
}

export function createAnthropicLLM(cfg: AnthropicConfig): LLM {
  const client = new Anthropic({ apiKey: cfg.apiKey });

  const stream = async function* (opts: StreamOpts): AsyncIterable<StreamEvent> {
    const model = pickModel(cfg, opts.model);
    const params: Anthropic.MessageStreamParams = {
      model,
      system: opts.system,
      messages: toAnthropicMessages(opts.messages),
      max_tokens: opts.maxTokens ?? 1024,
      temperature: opts.temperature ?? 0.7,
      ...(opts.tools && opts.tools.length
        ? { tools: opts.tools as unknown as Anthropic.Tool[] }
        : {}),
    };

    const responseStream = client.messages.stream(params);
    const toolBuffers = new Map<number, { id: string; name: string; jsonAcc: string }>();

    for await (const event of responseStream) {
      if (event.type === 'content_block_start') {
        const block = event.content_block;
        if (block.type === 'tool_use') {
          toolBuffers.set(event.index, { id: block.id, name: block.name, jsonAcc: '' });
        }
      } else if (event.type === 'content_block_delta') {
        const d = event.delta;
        if (d.type === 'text_delta') {
          yield { type: 'text', delta: d.text };
        } else if (d.type === 'input_json_delta') {
          const buf = toolBuffers.get(event.index);
          if (buf) buf.jsonAcc += d.partial_json;
        }
      } else if (event.type === 'content_block_stop') {
        const buf = toolBuffers.get(event.index);
        if (buf) {
          let input: Record<string, unknown> = {};
          try {
            input = buf.jsonAcc ? JSON.parse(buf.jsonAcc) : {};
          } catch (err) {
            log.warn('tool_use json parse failed', { name: buf.name });
          }
          const tool: ToolUse = { id: buf.id, name: buf.name, input };
          yield { type: 'tool_use', tool };
          toolBuffers.delete(event.index);
        }
      } else if (event.type === 'message_stop') {
        // handled below by final message
      }
    }

    const finalMsg = await responseStream.finalMessage();
    yield { type: 'done', stopReason: finalMsg.stop_reason ?? undefined };
  };

  return {
    async classify(systemPrompt: string, input: string): Promise<string> {
      const res = await client.messages.create({
        model: cfg.modelFast,
        system: systemPrompt,
        max_tokens: 32,
        temperature: 0,
        messages: [{ role: 'user', content: input }],
      });
      const text = res.content
        .map((b) => (b.type === 'text' ? b.text : ''))
        .join('')
        .trim();
      return text;
    },

    stream,

    async complete(opts: CompleteOpts): Promise<CompleteResult> {
      let text = '';
      const toolUses: ToolUse[] = [];
      let stopReason: string | undefined;
      for await (const ev of stream(opts)) {
        if (ev.type === 'text') text += ev.delta;
        else if (ev.type === 'tool_use') toolUses.push(ev.tool);
        else if (ev.type === 'done') stopReason = ev.stopReason;
      }
      return { text, toolUses, stopReason };
    },
  };
}
