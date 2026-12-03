import { useId } from 'react';
import { useMeta } from '../hooks/useMeta';

type Family = 'football' | 'racket' | 'basketball' | 'volleyball' | 'table';

/** Màu mặt sân + kiểu vạch kẻ theo môn */
const SPORT_STYLE: Record<string, { family: Family; color: string }> = {
  football5: { family: 'football', color: '#1f7a45' },
  football7: { family: 'football', color: '#1b6e3e' },
  football11: { family: 'football', color: '#176236' },
  badminton: { family: 'racket', color: '#1f68a3' },
  tennis: { family: 'racket', color: '#c0582c' },
  pickleball: { family: 'racket', color: '#128a80' },
  basketball: { family: 'basketball', color: '#c4772a' },
  volleyball: { family: 'volleyball', color: '#c4962c' },
  tabletennis: { family: 'table', color: '#2a4f9a' },
};
const FALLBACK = { family: 'football' as Family, color: '#4d535c' };

const styleOf = (sport: string | undefined): { family: Family; color: string } =>
  (sport ? SPORT_STYLE[sport] : undefined) ?? FALLBACK;

export const sportColor = (sport: string | undefined): string => styleOf(sport).color;

function Lines({ family }: { family: Family }) {
  switch (family) {
    case 'football':
      return (
        <>
          <rect x="20" y="16" width="280" height="128" />
          <path d="M160 16v128" />
          <circle cx="160" cy="80" r="22" />
          <rect x="20" y="48" width="36" height="64" />
          <rect x="264" y="48" width="36" height="64" />
        </>
      );
    case 'racket':
      return (
        <>
          <rect x="30" y="20" width="260" height="120" />
          <path d="M30 38h260M30 122h260M160 20v120" />
          <path d="M100 38v84M220 38v84M100 80h120" />
        </>
      );
    case 'basketball':
      return (
        <>
          <rect x="20" y="16" width="280" height="128" />
          <path d="M160 16v128" />
          <circle cx="160" cy="80" r="20" />
          <rect x="20" y="58" width="50" height="44" />
          <rect x="250" y="58" width="50" height="44" />
          <path d="M20 26a64 54 0 0 1 0 108M300 26a64 54 0 0 0 0 108" />
        </>
      );
    case 'volleyball':
      return (
        <>
          <rect x="40" y="24" width="240" height="112" />
          <path d="M160 24v112M120 24v112M200 24v112" />
        </>
      );
    case 'table':
      return (
        <>
          <rect x="70" y="36" width="180" height="88" />
          <path d="M160 36v88M70 80h180" />
        </>
      );
  }
}

/** Hình mặt sân nhìn từ trên, chiếu đèn đêm – dùng làm ảnh bìa thay cho ảnh thật */
export function CourtArt({
  sport,
  className,
  swoosh = false,
}: {
  sport: string | undefined;
  className?: string;
  /** vệt sáng xanh chuối chéo khung (dùng cho ảnh lớn) */
  swoosh?: boolean;
}) {
  const style = styleOf(sport);
  const id = useId().replace(/:/g, '');
  return (
    <svg
      className={className}
      viewBox="0 0 320 160"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={{ background: '#08090a', display: 'block' }}
    >
      <defs>
        <pattern id={`s${id}`} width="40" height="160" patternUnits="userSpaceOnUse">
          <rect width="20" height="160" fill="#fff" opacity="0.04" />
        </pattern>
        <radialGradient id={`l${id}`} cx="0.5" cy="-0.1" r="0.95">
          <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`v${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect width="320" height="160" fill={style.color} opacity="0.85" />
      <rect width="320" height="160" fill={`url(#s${id})`} />
      <g fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.8">
        <Lines family={style.family} />
      </g>
      <rect width="320" height="160" fill={`url(#l${id})`} />
      <rect width="320" height="160" fill={`url(#v${id})`} />
      {swoosh && (
        <path
          d="M-20 150 C 90 140 200 110 340 40"
          fill="none"
          stroke="#d4f78a"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.9"
        />
      )}
    </svg>
  );
}

/** Nhãn môn thể thao: chấm màu + tên ngắn */
export function SportTag({ sport }: { sport: string }) {
  const { sport: info } = useMeta();
  return (
    <span className="sport-tag">
      <i style={{ background: sportColor(sport) }} />
      {info(sport).short}
    </span>
  );
}
