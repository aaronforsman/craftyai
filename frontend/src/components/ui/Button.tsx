import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  leading?: ReactNode;
  trailing?: ReactNode;
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  leading,
  trailing,
  fullWidth,
  className = '',
  children,
  ...rest
}: Props) {
  const base =
    variant === 'primary'
      ? 'btn-primary'
      : variant === 'secondary'
      ? 'btn-secondary'
      : variant === 'ghost'
      ? 'btn-ghost'
      : 'btn-danger';
  const sizing =
    size === 'sm'
      ? 'text-sm py-2 px-4'
      : size === 'lg'
      ? 'text-base py-4 px-8'
      : '';
  const width = fullWidth ? 'w-full' : '';
  return (
    <button {...rest} className={`${base} ${sizing} ${width} ${className}`.trim()}>
      {leading}
      {children}
      {trailing}
    </button>
  );
}
