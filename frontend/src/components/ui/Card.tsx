import type { HTMLAttributes, ReactNode } from 'react';

interface Props extends HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  children?: ReactNode;
}

export function Card({ hoverable, className = '', children, ...rest }: Props) {
  return (
    <div {...rest} className={`card ${hoverable ? 'card-hover' : ''} ${className}`.trim()}>
      {children}
    </div>
  );
}
