import { BottomSheet } from '@/components/ui/BottomSheet';
import { ChatBubble } from '@/components/chat/ChatBubble';
import { ChatInput } from '@/components/chat/ChatInput';
import { QuickReplies } from '@/components/chat/QuickReplyChip';
import type { UiMessage } from '@/state/useChatStore';

interface Props {
  open: boolean;
  onClose: () => void;
  messages: UiMessage[];
  quickReplies: string[];
  streaming: boolean;
  onSend: (text: string) => void;
  /** Show rescue messages only — caller filters by recent state shifts. */
}

export function RescueModal({
  open,
  onClose,
  messages,
  quickReplies,
  streaming,
  onSend,
}: Props) {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      sideOnDesktop
      title={
        <span className="flex items-center gap-2">
          <span className="bg-amber text-white text-xs font-mono font-bold rounded px-1.5 py-0.5">
            SOS
          </span>
          Get Unstuck
        </span>
      }
    >
      <div className="flex flex-col gap-3">
        {messages.length === 0 ? (
          <p className="text-pencil text-sm">
            Tell me what's getting in the way and I'll help you fix it.
          </p>
        ) : (
          messages.map((m) => (
            <ChatBubble key={m.id} role={m.role === 'user' ? 'user' : 'assistant'}>
              {m.content}
            </ChatBubble>
          ))
        )}
        <QuickReplies labels={quickReplies} onPick={onSend} disabled={streaming} />
      </div>
      <div className="sticky bottom-0 -mx-5 mt-4 px-5 pt-3 pb-2 bg-chalk border-t border-pebble">
        <ChatInput
          onSend={onSend}
          disabled={streaming}
          placeholder="Ask anything about your project…"
        />
      </div>
    </BottomSheet>
  );
}
