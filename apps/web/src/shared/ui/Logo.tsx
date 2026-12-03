/** Logo SanGo: biểu tượng mặt sân nhìn từ trên + chữ */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="10" fill="var(--primary)" />
      <rect
        x="6.5"
        y="8.5"
        width="19"
        height="15"
        rx="2.5"
        fill="none"
        stroke="var(--on-primary)"
        strokeWidth="2"
      />
      <path d="M16 8.5v15" stroke="var(--on-primary)" strokeWidth="2" />
      <circle cx="16" cy="16" r="3" fill="var(--on-primary)" />
    </svg>
  );
}

export function Wordmark({ size = 28 }: { size?: number }) {
  return (
    <span className="wordmark">
      <LogoMark size={size} />
      <span>
        San<span className="go">Go</span>
      </span>
    </span>
  );
}

/** Vạch kẻ sân bóng làm nền trang trí */
export function CourtLines({ className = 'court-lines' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="none" stroke="#fff" strokeWidth="3">
        <rect x="30" y="30" width="540" height="340" />
        <path d="M300 30v340" />
        <circle cx="300" cy="200" r="58" />
        <rect x="30" y="110" width="90" height="180" />
        <rect x="480" y="110" width="90" height="180" />
        <rect x="30" y="160" width="34" height="80" />
        <rect x="536" y="160" width="34" height="80" />
      </g>
    </svg>
  );
}
