import type { OwnerVenue } from '@sango/shared';
import { Select } from '@/shared/ui/Field';

interface VenueSelectProps {
  venues: OwnerVenue[];
  value: number | undefined;
  onChange: (id: number | undefined) => void;
  /** Cho phép chọn "Tất cả cụm sân" */
  allowAll?: boolean;
}

export function VenueSelect({ venues, value, onChange, allowAll = false }: VenueSelectProps) {
  return (
    <Select
      value={value ?? ''}
      style={{ width: 'auto' }}
      onChange={(e) => {
        onChange(Number(e.target.value) || undefined);
      }}
    >
      {allowAll && <option value="">Tất cả cụm sân</option>}
      {venues.map((v) => (
        <option key={v.id} value={v.id}>
          {v.name}
        </option>
      ))}
    </Select>
  );
}
