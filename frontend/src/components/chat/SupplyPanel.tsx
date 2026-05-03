import type { SupplyItem } from '@/lib/types';
import { SupplyChip } from './SupplyChip';

interface Props {
  supplies: SupplyItem[];
  className?: string;
  /** Show as the tablet split-pane variant (rectangular card) instead of bottom sheet content. */
  variant?: 'panel' | 'inline';
}

export function SupplyPanel({ supplies, className = '', variant = 'panel' }: Props) {
  const confirmedCount = supplies.filter((s) => s.confirmed).length;
  return (
    <aside
      className={`bg-pebble rounded-card flex flex-col ${
        variant === 'panel' ? 'h-full' : ''
      } ${className}`.trim()}
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-pencil/15">
        <h3 className="text-h3 text-plum">Supplies</h3>
        <span className="text-chip font-mono text-pencil">
          {confirmedCount}/{supplies.length || 0} confirmed
        </span>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {supplies.length === 0 ? (
          <p className="text-pencil text-caption">
            Tell CraftyAI what you've got — supplies you mention will show up here.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {supplies.map((s) => (
              <SupplyChip key={s.name} item={s} />
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
