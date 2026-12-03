import type { ReactNode } from 'react';
import { cn } from '../lib/format';

export interface TabItem<T extends string> {
  value: T;
  label: ReactNode;
  count?: number;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function Tabs<T extends string>({ items, value, onChange }: TabsProps<T>) {
  return (
    <div className="tabs" role="tablist">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={item.value === value}
          className={cn('tab', item.value === value && 'on')}
          style={{
            background: 'none',
            borderTop: 'none',
            borderLeft: 'none',
            borderRight: 'none',
            font: 'inherit',
          }}
          onClick={() => {
            onChange(item.value);
          }}
        >
          {item.label}
          {item.count !== undefined && <span className="tab-count">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Dãy chip chọn 1 giá trị (vd. lọc theo môn) */
export function ChipGroup<T extends string>({ items, value, onChange }: TabsProps<T>) {
  return (
    <div className="chips">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          className={cn('chip', item.value === value && 'on')}
          onClick={() => {
            onChange(item.value);
          }}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
