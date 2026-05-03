import { apiBase, tokenStore } from './api';
import type { Message, Project } from './types';

export type ChatStreamEvent =
  | { type: 'user_message'; message: Message }
  | { type: 'text'; delta: string }
  | { type: 'tool'; effect: { name: string; input: unknown; result: unknown; applied: boolean } }
  | { type: 'state'; state: Project['currentState'] }
  | { type: 'quickReplies'; labels: string[] }
  | { type: 'project'; project: Project }
  | { type: 'assistant_message'; message: Message }
  | { type: 'safety'; layer: 'input' | 'output'; category: string }
  | { type: 'error'; message: string }
  | { type: 'done' };

export interface ChatStreamHandle {
  cancel(): void;
  done: Promise<void>;
}

interface StartArgs {
  projectId: string;
  endpoint: 'message' | 'stuck';
  body?: Record<string, unknown>;
  onEvent: (ev: ChatStreamEvent) => void;
  onError?: (err: Error) => void;
}

export function startChatStream({ projectId, endpoint, body, onEvent, onError }: StartArgs): ChatStreamHandle {
  const ctrl = new AbortController();
  const done = (async () => {
    try {
      const res = await fetch(`${apiBase}/chat/${projectId}/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          ...(tokenStore.getAccess()
            ? { Authorization: `Bearer ${tokenStore.getAccess()}` }
            : {}),
        },
        body: body ? JSON.stringify(body) : '{}',
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        throw new Error(`stream_failed_${res.status}`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done: streamDone, value } = await reader.read();
        if (streamDone) break;
        buffer += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buffer.indexOf('\n\n')) >= 0) {
          const block = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 2);
          const lines = block.split('\n').filter((l) => l && !l.startsWith(':'));
          let event = 'message';
          let data = '';
          for (const line of lines) {
            if (line.startsWith('event:')) event = line.slice(6).trim();
            else if (line.startsWith('data:')) data += line.slice(5).trim();
          }
          if (!data) continue;
          try {
            const parsed = JSON.parse(data);
            onEvent({ ...parsed, type: parsed.type ?? event } as ChatStreamEvent);
          } catch {
            // ignore unparseable
          }
        }
      }
    } catch (err) {
      if ((err as any)?.name === 'AbortError') return;
      onError?.(err as Error);
    }
  })();
  return {
    cancel: () => ctrl.abort(),
    done,
  };
}
