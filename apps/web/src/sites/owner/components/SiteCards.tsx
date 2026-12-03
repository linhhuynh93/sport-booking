/** Website riêng: chọn giao diện + xác minh tên miền riêng */
import type { SiteTheme } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { CircleCheck, Copy, Palette, ShieldQuestion } from 'lucide-react';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { cn } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useToast } from '@/shared/ui/Toast';
import { ownerApi, ownerKeys } from '../api';

export const THEME_LABEL: Record<SiteTheme, { name: string; hint: string; swatch: [string, string] }> = {
  classic: {
    name: 'Cổ điển',
    hint: 'Nền sáng, màu thương hiệu làm điểm nhấn',
    swatch: ['#f8f7f3', '#1c4040'],
  },
  night: { name: 'Ban đêm', hint: 'Nền tối sang trọng, hợp sân có đèn', swatch: ['#121a1a', '#d4f78a'] },
  bold: { name: 'Nổi bật', hint: 'Đầu trang phủ màu thương hiệu, chữ lớn', swatch: ['#ffffff', '#e4572e'] },
  minimal: {
    name: 'Tối giản',
    hint: 'Trắng, bo góc nhỏ, tập trung vào lịch sân',
    swatch: ['#ffffff', '#111111'],
  },
};

export function ThemePicker({ value, onChange }: { value: SiteTheme; onChange: (t: SiteTheme) => void }) {
  return (
    <div className="card">
      <h3 className="icon-text">
        <Palette size={18} /> Giao diện website
      </h3>
      <div className="theme-grid">
        {(Object.keys(THEME_LABEL) as SiteTheme[]).map((t) => {
          const info = THEME_LABEL[t];
          return (
            <button
              key={t}
              type="button"
              className={cn('theme-option', value === t && 'on')}
              onClick={() => {
                onChange(t);
              }}
            >
              <span className="theme-swatch" style={{ background: info.swatch[0] }}>
                <i style={{ background: info.swatch[1] }} />
              </span>
              <b>{info.name}</b>
              <span className="tiny faint">{info.hint}</span>
            </button>
          );
        })}
      </div>
      <p className="tiny faint" style={{ marginBottom: 0 }}>
        Bấm <b>Lưu thay đổi</b> để áp dụng cho website riêng.
      </p>
    </div>
  );
}

export function DomainVerifyCard() {
  const toast = useToast();
  const { data } = useQuery({ queryKey: ownerKeys.domain, queryFn: ownerApi.domain });
  const verify = useApiMutation(() => ownerApi.verifyDomain(), {
    invalidate: [ownerKeys.domain, ownerKeys.org],
    onSuccess: (r) => {
      if (r.verified) toast.success(r.message);
      else toast.error(new Error(r.message));
    },
  });
  if (!data) return null;
  const copy = (text: string): void => {
    void navigator.clipboard.writeText(text).then(() => {
      toast.success('Đã sao chép');
    });
  };
  return (
    <div className="card">
      <div className="row between">
        <h3 style={{ margin: 0 }} className="icon-text">
          {data.verified ? <CircleCheck size={18} /> : <ShieldQuestion size={18} />} Xác minh tên miền
        </h3>
        {data.verified ? <Badge tone="green">Đã xác minh</Badge> : <Badge tone="orange">Chưa xác minh</Badge>}
      </div>
      {!data.verified && (
        <>
          <p className="small muted">
            Thêm bản ghi <b>TXT</b> sau ở trang quản lý tên miền, chờ vài phút rồi bấm Kiểm tra. Website chỉ
            chạy trên tên miền riêng sau khi xác minh.
          </p>
          {[
            ['Tên (host)', data.record_name],
            ['Giá trị', data.record_value],
          ].map(([label, value]) => (
            <div key={label} className="list-row split small">
              <span className="faint">{label}</span>
              <span className="row nowrap">
                <code style={{ wordBreak: 'break-all' }}>{value}</code>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Sao chép"
                  onClick={() => {
                    copy(value ?? '');
                  }}
                >
                  <Copy size={14} />
                </Button>
              </span>
            </div>
          ))}
          <Button
            size="sm"
            loading={verify.isPending}
            style={{ marginTop: 10 }}
            onClick={() => {
              verify.mutate();
            }}
          >
            Kiểm tra bản ghi
          </Button>
        </>
      )}
    </div>
  );
}
