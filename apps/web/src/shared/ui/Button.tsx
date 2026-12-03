import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../lib/format';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  block?: boolean;
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'btn',
        variant !== 'primary' && variant,
        size !== 'md' && size,
        block && 'block',
        className,
      )}
      disabled={disabled ?? loading}
      {...rest}
    >
      {loading ? (
        <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2, margin: 0 }} />
      ) : (
        children
      )}
    </button>
  );
}
