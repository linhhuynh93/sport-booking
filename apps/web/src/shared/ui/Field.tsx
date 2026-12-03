import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label>
        {label}
        <div style={{ marginTop: 5, fontWeight: 400 }}>{children}</div>
      </label>
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="input" {...props} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className="input" {...props} />;
}

export function Select({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className="input" {...props}>
      {children}
    </select>
  );
}

/** Ô chọn giờ 0..24 */
export function HourSelect({
  value,
  onChange,
  from = 0,
  to = 24,
}: {
  value: number;
  onChange: (h: number) => void;
  from?: number;
  to?: number;
}) {
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return (
    <Select
      value={value}
      onChange={(e) => {
        onChange(Number(e.target.value));
      }}
    >
      {hours.map((h) => (
        <option key={h} value={h}>
          {String(h).padStart(2, '0')}:00
        </option>
      ))}
    </Select>
  );
}
