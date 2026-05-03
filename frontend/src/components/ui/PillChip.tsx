import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Tone = 'sunshine' | 'lavender' | 'mint' | 'sky' | 'coral' | 'pebble';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
  active?: boolean;
  leading?: ReactNode;
  children?: ReactNode;
}

const toneClass: Record<Tone, string> = {
  sunshine: 'bg-sunshine text-plum',
  lavender: 'bg-lavender/80 text-plum',
  mint: 'bg-mint text-plum',
  sky: 'bg-sky text-plum',
  coral: 'bg-coral text-white',
  pebble: 'bg-pebble text-ink border border-pencil/30',
};

export function PillChip({ tone = 'pebble', active, leading, className = '', children, ...rest }: Props) {
  const cls = active ? toneClass.coral : toneClass[tone];
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition active:scale-[0.98] ${cls} ${className}`.trim()}
    >
      {leading}
      {children}
    </button>
  );
}
