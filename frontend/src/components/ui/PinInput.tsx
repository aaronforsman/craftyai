import { useEffect, useRef, useState } from 'react';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  autoFocus?: boolean;
  disabled?: boolean;
}

export function PinInput({ value, onChange, onComplete, autoFocus, disabled }: Props) {
  const [refs] = useState<Array<HTMLInputElement | null>>(() => Array.from({ length: 4 }, () => null));
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoFocus) refs[0]?.focus();
  }, [autoFocus, refs]);

  const handleChange = (i: number, ch: string) => {
    if (disabled) return;
    const digit = ch.replace(/\D/g, '').slice(-1);
    const arr = value.split('');
    while (arr.length < 4) arr.push('');
    arr[i] = digit;
    const next = arr.join('').slice(0, 4);
    onChange(next);
    if (digit && i < 3) refs[i + 1]?.focus();
    if (next.length === 4 && next.replace(/\D/g, '').length === 4) onComplete?.(next);
  };

  const handleKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !value[i] && i > 0) {
      refs[i - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && i > 0) refs[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < 3) refs[i + 1]?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const data = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (!data) return;
    e.preventDefault();
    onChange(data.padEnd(0, ''));
    if (data.length === 4) onComplete?.(data);
  };

  return (
    <div ref={containerRef} className="flex gap-3 justify-center">
      {[0, 1, 2, 3].map((i) => (
        <input
          key={i}
          ref={(el) => {
            refs[i] = el;
          }}
          type="tel"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={1}
          value={value[i] ?? ''}
          disabled={disabled}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKey(i, e)}
          onPaste={handlePaste}
          className="w-14 h-16 text-center text-2xl font-extrabold text-plum bg-pebble border-[1.5px] border-pencil/40 rounded-chip focus:outline-none focus:border-coral focus:bg-white"
        />
      ))}
    </div>
  );
}
