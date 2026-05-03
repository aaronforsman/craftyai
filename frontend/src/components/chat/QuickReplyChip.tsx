interface Props {
  labels: string[];
  onPick: (label: string) => void;
  disabled?: boolean;
}

export function QuickReplies({ labels, onPick, disabled }: Props) {
  if (!labels.length) return null;
  return (
    <div className="flex flex-wrap gap-2 pl-9">
      {labels.map((l) => (
        <button
          key={l}
          type="button"
          disabled={disabled}
          onClick={() => onPick(l)}
          className="quick-reply disabled:opacity-50"
        >
          {l}
        </button>
      ))}
    </div>
  );
}
