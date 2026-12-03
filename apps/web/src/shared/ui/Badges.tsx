import type { BookingSource, BookingStatus, PaymentStatus } from '@sango/shared';
import type { ReactNode } from 'react';
import { useMeta } from '../hooks/useMeta';
import { cn, PAYMENT_STATUS_LABEL, SOURCE_LABEL } from '../lib/format';

export type Tone = 'green' | 'orange' | 'red' | 'blue' | 'gray';

export function Badge({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cn('badge', tone !== 'gray' && tone)}>{children}</span>;
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  const { statusLabel } = useMeta();
  return <span className={`badge ${status}`}>{statusLabel(status)}</span>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <span className={`badge ${status}`}>{PAYMENT_STATUS_LABEL[status]}</span>;
}

const SOURCE_TONE: Record<BookingSource, Tone> = { online: 'blue', walkin: 'green', block: 'gray' };

export function SourceBadge({ source }: { source: BookingSource }) {
  return <Badge tone={SOURCE_TONE[source]}>{SOURCE_LABEL[source]}</Badge>;
}
