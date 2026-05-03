export type ChatRole = 'user' | 'assistant';

/**
 * Anthropic-style content blocks. We mirror the subset we actually need so the
 * agentic tool loop can append tool_use / tool_result turns without losing type safety.
 */
export type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }
  | {
      type: 'tool_result';
      tool_use_id: string;
      content: string;
      is_error?: boolean;
    };

export interface ChatMsg {
  role: ChatRole;
  content: string | ContentBlock[];
}

export interface ToolDef {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

export interface ToolUse {
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export type StreamEvent =
  | { type: 'text'; delta: string }
  | { type: 'tool_use'; tool: ToolUse }
  | { type: 'done'; stopReason?: string };

export type ModelTier = 'fast' | 'main';

export interface StreamOpts {
  system: string;
  messages: ChatMsg[];
  tools?: ToolDef[];
  model?: ModelTier;
  maxTokens?: number;
  temperature?: number;
}

export interface CompleteOpts extends StreamOpts {}

export interface CompleteResult {
  text: string;
  toolUses: ToolUse[];
  stopReason?: string;
}

export interface LLM {
  classify(systemPrompt: string, input: string): Promise<string>;
  stream(opts: StreamOpts): AsyncIterable<StreamEvent>;
  complete(opts: CompleteOpts): Promise<CompleteResult>;
}
