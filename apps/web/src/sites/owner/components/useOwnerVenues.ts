import type { OwnerVenue } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { ownerApi, ownerKeys } from '../api';

/** Danh sách cụm sân của chủ + cụm đang chọn (lưu trên URL ?venue=) */
export function useOwnerVenues(): {
  venues: OwnerVenue[];
  isLoading: boolean;
  venue: OwnerVenue | undefined;
  venueId: number | undefined;
  setVenueId: (id: number | undefined) => void;
} {
  const { data = [], isLoading } = useQuery({ queryKey: ownerKeys.venues, queryFn: ownerApi.venues });
  const [params, setParams] = useSearchParams();
  const fromUrl = Number(params.get('venue')) || undefined;
  const venue = data.find((v) => v.id === fromUrl);
  return {
    venues: data,
    isLoading,
    venue,
    venueId: venue?.id,
    setVenueId: (id) => {
      const next = new URLSearchParams(params);
      if (id) next.set('venue', String(id));
      else next.delete('venue');
      setParams(next, { replace: true });
    },
  };
}
