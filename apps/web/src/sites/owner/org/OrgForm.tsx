import type { OrgInput } from '@sango/shared';
import { useState } from 'react';
import { slugify } from '@/shared/lib/slug';
import { Field, TextArea, TextInput } from '@/shared/ui/Field';

export const EMPTY_ORG: OrgInput = {
  name: '',
  slug: '',
  tagline: '',
  description: '',
  logo_emoji: '',
  brand_color: '#0b6e4f',
  phone: '',
  email: '',
  facebook: '',
  bank_info: '',
  custom_domain: '',
};

const COLORS = ['#0b6e4f', '#1d5fd1', '#d6461a', '#6d3fc0', '#b4233c', '#0e7490', '#4d7c0f', '#17191c'];

interface OrgFormProps {
  value: OrgInput;
  onChange: (value: OrgInput) => void;
  /** Đầy đủ (trang cài đặt) hay rút gọn (tạo nhanh) */
  full?: boolean;
}

/** Form thông tin tổ chức – dùng cho tạo mới và trang cài đặt */
export function OrgForm({ value, onChange, full = false }: OrgFormProps) {
  // tự sinh địa chỉ web theo tên cho tới khi người dùng sửa tay
  const [slugTouched, setSlugTouched] = useState(Boolean(value.slug));
  const set = <K extends keyof OrgInput>(key: K, v: OrgInput[K]): void => {
    onChange({ ...value, [key]: v });
  };

  return (
    <>
      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Tên tổ chức / thương hiệu">
          <TextInput
            value={value.name}
            placeholder="VD: Thành Công Sports"
            onChange={(e) => {
              const name = e.target.value;
              onChange({ ...value, name, slug: slugTouched ? value.slug : slugify(name) });
            }}
          />
        </Field>
        <Field label="Địa chỉ web" hint={`sango.vn/o/${value.slug || '...'}`}>
          <TextInput
            value={value.slug}
            onChange={(e) => {
              setSlugTouched(true);
              set('slug', e.target.value.toLowerCase());
            }}
          />
        </Field>
      </div>
      <Field label="Khẩu hiệu">
        <TextInput
          value={value.tagline}
          placeholder="VD: Hệ thống sân bóng & cầu lông tại TP.HCM"
          onChange={(e) => {
            set('tagline', e.target.value);
          }}
        />
      </Field>
      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Màu thương hiệu">
          <div className="row" style={{ gap: 6 }}>
            {COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={color}
                className="color-dot"
                style={{
                  background: color,
                  outline: color === value.brand_color ? `3px solid ${color}55` : 'none',
                }}
                onClick={() => {
                  set('brand_color', color);
                }}
              />
            ))}
            <input
              type="color"
              value={value.brand_color}
              onChange={(e) => {
                set('brand_color', e.target.value);
              }}
            />
          </div>
        </Field>
      </div>
      {full && (
        <>
          <Field label="Giới thiệu">
            <TextArea
              rows={3}
              value={value.description}
              onChange={(e) => {
                set('description', e.target.value);
              }}
            />
          </Field>
          <div className="grid grid-3" style={{ gap: 10 }}>
            <Field label="Hotline">
              <TextInput
                inputMode="tel"
                value={value.phone}
                onChange={(e) => {
                  set('phone', e.target.value);
                }}
              />
            </Field>
            <Field label="Email">
              <TextInput
                type="email"
                value={value.email}
                onChange={(e) => {
                  set('email', e.target.value);
                }}
              />
            </Field>
            <Field label="Facebook / Zalo OA">
              <TextInput
                value={value.facebook}
                onChange={(e) => {
                  set('facebook', e.target.value);
                }}
              />
            </Field>
          </div>
          <Field
            label="Tài khoản nhận tiền đối soát"
            hint="Sàn chuyển tiền thu hộ hàng tháng vào tài khoản này"
          >
            <TextInput
              value={value.bank_info}
              placeholder="VD: Vietcombank 0123456789 – CONG TY ABC"
              onChange={(e) => {
                set('bank_info', e.target.value);
              }}
            />
          </Field>
        </>
      )}
    </>
  );
}
