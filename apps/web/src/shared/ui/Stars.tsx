import { Star } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../lib/format';

export function Stars({ value, size = 14 }: { value: number | null | undefined; size?: number }) {
  const filled = Math.round(value ?? 0);
  return (
    <span className="stars" aria-label={`${String(value ?? 0)} sao`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          className={n > filled ? 'off' : undefined}
          fill="currentColor"
          strokeWidth={0}
        />
      ))}
    </span>
  );
}

export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="star-input" role="radiogroup" aria-label="Chọn số sao">
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          role="radio"
          aria-checked={value === n}
          tabIndex={0}
          className={cn(n <= shown && 'on')}
          onMouseEnter={() => {
            setHover(n);
          }}
          onMouseLeave={() => {
            setHover(0);
          }}
          onClick={() => {
            onChange(n);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onChange(n);
          }}
        >
          <Star size={32} fill="currentColor" strokeWidth={0} />
        </span>
      ))}
    </div>
  );
}
