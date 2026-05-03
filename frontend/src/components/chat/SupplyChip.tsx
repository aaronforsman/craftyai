import type { SupplyItem } from '@/lib/types';

interface Props {
  item: SupplyItem;
  onRemove?: (name: string) => void;
}

export function SupplyChip({ item, onRemove }: Props) {
  const dimmed = !item.confirmed ? 'opacity-70' : '';
  return (
    <span className={`supply-chip ${dimmed}`} title={item.confirmed ? 'Confirmed' : 'Not yet confirmed'}>
      <span className="uppercase tracking-wide">{item.name}</span>
      {item.color && <span className="text-[10px] opacity-70">{item.color}</span>}
      {item.quantity && <span className="text-[10px] opacity-70">{item.quantity}</span>}
      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(item.name)}
          aria-label={`Remove ${item.name}`}
          className="ml-1 text-plum/70 hover:text-plum"
        >
          ×
        </button>
      )}
    </span>
  );
}
