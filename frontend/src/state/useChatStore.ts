import { create } from 'zustand';
import type { Message, Project } from '@/lib/types';

export interface UiMessage extends Omit<Message, 'projectId'> {
  projectId?: string;
  pending?: boolean;
}

interface ChatState {
  project: Project | null;
  messages: UiMessage[];
  quickReplies: string[];
  streaming: boolean;
  setProject(p: Project | null): void;
  setMessages(msgs: UiMessage[]): void;
  appendMessage(msg: UiMessage): void;
  upsertMessage(msg: UiMessage): void;
  appendDelta(id: string, delta: string): void;
  setQuickReplies(labels: string[]): void;
  clearQuickReplies(): void;
  setStreaming(b: boolean): void;
  reset(): void;
}

export const useChatStore = create<ChatState>((set) => ({
  project: null,
  messages: [],
  quickReplies: [],
  streaming: false,
  setProject(p) {
    set({ project: p });
  },
  setMessages(msgs) {
    set({ messages: msgs });
  },
  appendMessage(msg) {
    set((s) => ({ messages: [...s.messages, msg] }));
  },
  upsertMessage(msg) {
    set((s) => {
      const idx = s.messages.findIndex((m) => m.id === msg.id);
      if (idx >= 0) {
        const next = [...s.messages];
        next[idx] = msg;
        return { messages: next };
      }
      return { messages: [...s.messages, msg] };
    });
  },
  appendDelta(id, delta) {
    set((s) => {
      const idx = s.messages.findIndex((m) => m.id === id);
      if (idx < 0) return {};
      const next = [...s.messages];
      next[idx] = { ...next[idx], content: next[idx].content + delta };
      return { messages: next };
    });
  },
  setQuickReplies(labels) {
    set({ quickReplies: labels });
  },
  clearQuickReplies() {
    set({ quickReplies: [] });
  },
  setStreaming(b) {
    set({ streaming: b });
  },
  reset() {
    set({ project: null, messages: [], quickReplies: [], streaming: false });
  },
}));
