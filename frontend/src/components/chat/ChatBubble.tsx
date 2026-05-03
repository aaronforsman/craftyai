import type { ReactNode } from 'react';

interface Props {
  role: 'user' | 'assistant';
  children: ReactNode;
  pending?: boolean;
}

export function ChatBubble({ role, children, pending }: Props) {
  const isAi = role === 'assistant';
  return (
    <div
      className={`flex ${isAi ? 'justify-start' : 'justify-end'} ${
        pending ? 'opacity-80' : ''
      }`}
    >
      {isAi && (
        <div
          className="w-7 h-7 rounded-full bg-coral text-white grid place-items-center mt-1 mr-2 shrink-0 text-xs font-bold"
          aria-hidden
        >
          ✦
        </div>
      )}
      <div
        className={
          isAi
            ? 'max-w-[85%] md:max-w-[72%] rounded-bubble bg-white border-l-[3px] border-plum px-4 py-3 text-bubble text-ink shadow-sm'
            : 'max-w-[85%] md:max-w-[72%] rounded-bubble bg-coral text-white px-4 py-3 text-bubble rounded-br-lg'
        }
      >
        {children}
      </div>
    </div>
  );
}
