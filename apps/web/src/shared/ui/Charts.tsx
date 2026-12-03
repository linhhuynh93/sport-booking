import type { LucideIcon } from 'lucide-react';
import { formatMoney, formatMoneyShort } from '../lib/format';

export interface ChartSeries<K extends string> {
  key: K;
  label: string;
  color: string;
}

interface BarChartProps<K extends string> {
  data: ({ label: string } & Record<K, number>)[];
  series: ChartSeries<K>[];
  height?: number;
  format?: (n: number) => string;
}

const WIDTH = 640;
const PAD = { left: 44, right: 8, top: 10, bottom: 26 };

/** Biểu đồ cột chồng, SVG thuần */
export function BarChart<K extends string>({
  data,
  series,
  height = 220,
  format = formatMoneyShort,
}: BarChartProps<K>) {
  const totals = data.map((d) => series.reduce((sum, s) => sum + d[s.key], 0));
  const max = Math.max(1, ...totals);
  const step = 10 ** Math.floor(Math.log10(max));
  const top = Math.ceil(max / step) * step;
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const barW = innerW / Math.max(data.length, 1);
  const labelEvery = Math.ceil(data.length / 12);

  return (
    <div>
      <svg className="chart" viewBox={`0 0 ${WIDTH} ${height}`} role="img">
        {[0, 1, 2, 3, 4].map((i) => {
          const y = PAD.top + innerH - (innerH * i) / 4;
          return (
            <g key={i}>
              <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y} y2={y} stroke="#eef1f4" />
              <text x={PAD.left - 6} y={y + 3} textAnchor="end">
                {format((top * i) / 4)}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const x = PAD.left + i * barW + barW * 0.18;
          const w = barW * 0.64;
          let y = PAD.top + innerH;
          const tooltip = `${d.label}\n${series.map((s) => `${s.label}: ${d[s.key].toLocaleString('vi-VN')}`).join('\n')}`;
          return (
            <g key={d.label}>
              {series.map((s) => {
                const h = (d[s.key] / top) * innerH;
                y -= h;
                return (
                  <rect key={s.key} x={x} y={y} width={w} height={Math.max(h, 0)} fill={s.color} rx={2}>
                    <title>{tooltip}</title>
                  </rect>
                );
              })}
              {i % labelEvery === 0 && (
                <text x={x + w / 2} y={height - 8} textAnchor="middle">
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {series.length > 1 && (
        <div className="legend">
          {series.map((s) => (
            <span key={s.key}>
              <i style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Danh sách thanh ngang (xếp hạng) */
export function HBarList({
  rows,
  format = formatMoney,
}: {
  rows: { label: string; value: number }[];
  format?: (n: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div>
      {rows.map((r) => (
        <div key={r.label} className="bar-row">
          <div className="nowrap" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }} title={r.label}>
            {r.label}
          </div>
          <div className="track">
            <div className="fill" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
          <div className="right num small">{format(r.value)}</div>
        </div>
      ))}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="card stat">
      <div className="label">
        {Icon && <Icon size={15} />}
        {label}
      </div>
      <div className="value">{value}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}
