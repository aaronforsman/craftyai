import type { ReactNode } from 'react';
import { useEffect } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  /** When true, renders as a side-modal on tablet/desktop (md+) instead of full-screen sheet. */
  sideOnDesktop?: boolean;
}

export function BottomSheet({ open, onClose, title, children, sideOnDesktop }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const desktopPos = sideOnDesktop
    ? 'md:right-6 md:top-12 md:bottom-12 md:left-auto md:w-[440px] md:rounded-card md:max-h-none'
    : '';

  return (
    <div className="fixed inset-0 z-40">
      <div
        className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`absolute left-0 right-0 bottom-0 max-h-[88vh] bg-chalk rounded-t-3xl shadow-cardHover overflow-hidden flex flex-col ${desktopPos}`}
      >
        <div className="flex items-center justify-between px-5 pt-3 pb-2">
          <span className="block w-10 h-1 rounded-full bg-pencil/30 mx-auto md:hidden" />
        </div>
        <div className="flex items-center justify-between px-5 pb-3">
          <div className="text-h3 font-display text-plum">{title}</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-pebble flex items-center justify-center text-pencil hover:text-ink"
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-6 safe-bottom">{children}</div>
      </div>
    </div>
  );
}
