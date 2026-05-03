import { useState } from 'react';

interface Props {
  onSend: (text: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInput({ onSend, disabled, placeholder }: Props) {
  const [value, setValue] = useState('');

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue('');
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex items-center gap-2 bg-white rounded-full border border-pebble shadow-card px-2 py-1.5"
    >
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder ?? 'Ask CraftyAI anything…'}
        disabled={disabled}
        className="flex-1 bg-transparent px-3 py-2 outline-none text-bubble text-ink placeholder:text-pencil"
      />
      <button
        type="submit"
        disabled={disabled || !value.trim()}
        className="w-10 h-10 rounded-full bg-coral text-white grid place-items-center disabled:opacity-50"
        aria-label="Send"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </form>
  );
}
