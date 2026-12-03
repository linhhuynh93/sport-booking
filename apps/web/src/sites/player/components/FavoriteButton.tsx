import { Heart } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { cn } from '@/shared/lib/format';
import { playerApi, playerKeys } from '../api';
import { useLoginPrompt } from './LoginPrompt';

export function FavoriteButton({
  venueId,
  initial,
  className = 'btn secondary icon-only',
}: {
  venueId: number;
  initial: boolean;
  className?: string;
}) {
  const [favorite, setFavorite] = useState(initial);
  const { requireLogin } = useLoginPrompt();
  const toggle = useApiMutation(() => playerApi.toggleFavorite(venueId), {
    invalidate: [playerKeys.favorites],
    success: (r) => (r.favorite ? 'Đã thêm vào yêu thích' : 'Đã bỏ yêu thích'),
    onSuccess: (r) => {
      setFavorite(r.favorite);
    },
  });

  const onClick = (e: MouseEvent): void => {
    e.preventDefault(); // nút nằm trong thẻ Link
    e.stopPropagation();
    if (requireLogin()) toggle.mutate();
  };

  return (
    <button
      type="button"
      className={cn(className, favorite && 'on')}
      onClick={onClick}
      aria-label={favorite ? 'Bỏ yêu thích' : 'Yêu thích'}
      aria-pressed={favorite}
    >
      <Heart size={17} fill={favorite ? '#e0384b' : 'none'} color={favorite ? '#e0384b' : 'currentColor'} />
    </button>
  );
}
