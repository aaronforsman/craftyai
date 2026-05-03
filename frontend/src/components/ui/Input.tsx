import type { InputHTMLAttributes } from 'react';
import { forwardRef } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, Props>(function Input(
  { label, hint, error, className = '', ...rest },
  ref,
) {
  return (
    <label className="block w-full">
      {label && (
        <span className="block text-caption text-pencil mb-1.5 font-semibold">{label}</span>
      )}
      <input ref={ref} {...rest} className={`input-base ${className}`.trim()} />
      {error ? (
        <span className="mt-1 block text-caption text-amber font-semibold">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-caption text-pencil">{hint}</span>
      ) : null}
    </label>
  );
});
