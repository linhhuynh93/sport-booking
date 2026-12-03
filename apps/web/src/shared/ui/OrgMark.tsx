/** Ký hiệu tổ chức: chữ cái đầu trên nền màu thương hiệu */
export function OrgMark({
  name,
  color,
  className = 'org-mark',
}: {
  name: string;
  color: string;
  className?: string;
}) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <span className={className} style={{ background: color }} aria-hidden="true">
      {letters}
    </span>
  );
}
