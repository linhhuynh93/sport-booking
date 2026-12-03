import type { OrgDetail, OrgInput } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Gem, Lock } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useFeature, useMeta } from '@/shared/hooks/useMeta';
import { DomainVerifyCard, ThemePicker } from '../components/SiteCards';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { Field, TextInput } from '@/shared/ui/Field';
import { OrgMark } from '@/shared/ui/OrgMark';
import { Loading } from '@/shared/ui/Spinner';
import { ownerApi, ownerKeys } from '../api';
import { OrgForm } from '../org/OrgForm';

export function OrgSettingsPage() {
  const { data } = useQuery({ queryKey: ownerKeys.org, queryFn: ownerApi.org });
  if (!data) return <Loading />;
  return <OrgSettingsForm key={data.id} org={data} />;
}

const toInput = (o: OrgDetail): OrgInput => ({
  name: o.name,
  slug: o.slug,
  tagline: o.tagline,
  description: o.description,
  logo_emoji: o.logo_emoji,
  brand_color: o.brand_color,
  phone: o.phone,
  email: o.email,
  facebook: o.facebook,
  bank_info: o.bank_info,
  custom_domain: o.custom_domain ?? '',
  site_theme: o.site_theme,
});

function OrgSettingsForm({ org }: { org: OrgDetail }) {
  const confirm = useConfirm();
  const themes = useFeature('site_themes');
  const verify = useFeature('domain_verify');
  const [form, setForm] = useState(toInput(org));
  const save = useApiMutation(() => ownerApi.updateOrg(form), {
    success: 'Đã lưu thông tin tổ chức',
    invalidate: [ownerKeys.org, ownerKeys.orgs, ownerKeys.domain],
  });

  return (
    <>
      <PageHeader title="Tổ chức & website" />
      <div className="org-settings">
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            const changed = form.slug !== org.slug || form.custom_domain !== (org.custom_domain ?? '');
            if (!changed) {
              save.mutate();
              return;
            }
            void confirm({
              title: 'Đổi địa chỉ website?',
              message:
                'Đường dẫn cũ sẽ không còn hoạt động. Khách đã lưu link hoặc mã QR cũ cần được gửi địa chỉ mới.',
              confirmText: 'Lưu & đổi địa chỉ',
              danger: true,
            }).then((ok) => {
              if (ok) save.mutate();
            });
          }}
        >
          <h3>Thông tin thương hiệu</h3>
          <OrgForm value={form} onChange={setForm} full />
          <Button type="submit" loading={save.isPending}>
            Lưu thay đổi
          </Button>
        </form>
        <div className="stack">
          <SitePreview form={form} org={org} />
          {themes && (
            <ThemePicker
              value={form.site_theme ?? 'classic'}
              onChange={(site_theme) => {
                setForm({ ...form, site_theme });
              }}
            />
          )}
          {verify && org.custom_domain && org.plan === 'business' && <DomainVerifyCard />}
          <CustomDomainCard
            allowed={org.plan === 'business'}
            value={form.custom_domain}
            onChange={(custom_domain) => {
              setForm({ ...form, custom_domain });
            }}
          />
        </div>
      </div>
    </>
  );
}

/** Xem trước header website riêng + các đường dẫn truy cập */
function SitePreview({ form, org }: { form: OrgInput; org: OrgDetail }) {
  const { root_domain, site_urls } = useMeta();
  // website người chơi chạy riêng: dựng link theo địa chỉ site người chơi
  const player = new URL(site_urls.player);
  const port = player.port ? `:${player.port}` : '';
  const links = [
    { label: 'Trang trên SanGo', url: `${player.origin}/o/${org.slug}`, locked: false },
    {
      label: 'Tên miền con',
      url: `${player.protocol}//${org.slug}.${root_domain}${port}`,
      locked: org.plan === 'free',
    },
    ...(org.custom_domain
      ? [{ label: 'Tên miền riêng', url: `https://${org.custom_domain}`, locked: org.plan !== 'business' }]
      : []),
  ];
  return (
    <div className="card">
      <h3>Website riêng</h3>
      <div className="site-preview" style={{ background: form.brand_color }}>
        <OrgMark name={form.name || 'Tên'} color="rgba(255,255,255,0.18)" />
        <div>
          <b>{form.name || 'Tên tổ chức'}</b>
          <div className="tiny">{form.tagline || 'Khẩu hiệu của bạn'}</div>
        </div>
      </div>
      <p className="small muted">
        {org.venue_count} cụm sân · {org.member_count} thành viên. Khách đặt sân trên website riêng dùng chung
        tài khoản SanGo.
      </p>
      {links.map((l) => (
        <div key={l.label} className="list-row small">
          <div className="faint">{l.label}</div>
          {l.locked ? (
            <span className="icon-text faint">
              <Lock size={13} /> {l.url.replace(/^https?:\/\//, '')} ·{' '}
              <Link to="/billing">cần nâng cấp gói</Link>
            </span>
          ) : (
            <a href={l.url} target="_blank" rel="noreferrer" className="icon-text">
              {l.url.replace(/^https?:\/\//, '')} <ExternalLink size={13} />
            </a>
          )}
        </div>
      ))}
      {form.slug !== org.slug && (
        <p className="tiny faint">Lưu thay đổi để cập nhật đường dẫn theo địa chỉ web mới.</p>
      )}
    </div>
  );
}

function CustomDomainCard({
  value,
  allowed,
  onChange,
}: {
  value: string;
  allowed: boolean;
  onChange: (v: string) => void;
}) {
  const { root_domain } = useMeta();
  if (!allowed) {
    return (
      <div className="card">
        <h3>Tên miền riêng</h3>
        <p className="small muted">
          Dùng tên miền của bạn (VD <b>datsan.tencuaban.vn</b>) cho website đặt sân. Có trong gói Doanh
          nghiệp.
        </p>
        <Link to="/billing" className="btn secondary sm">
          <Gem size={14} /> Xem gói dịch vụ
        </Link>
      </div>
    );
  }
  return (
    <div className="card">
      <h3>Tên miền riêng</h3>
      <Field label="Tên miền" hint="Để trống nếu chưa dùng">
        <TextInput
          value={value}
          placeholder="datsan.tencuaban.vn"
          onChange={(e) => {
            onChange(e.target.value.trim().toLowerCase());
          }}
        />
      </Field>
      <ol className="small muted" style={{ paddingLeft: 18, margin: 0 }}>
        <li>
          Vào trang quản lý tên miền, tạo bản ghi <b>CNAME</b> trỏ về <code>sites.{root_domain}</code>.
        </li>
        <li>Nhập tên miền ở trên và lưu.</li>
        <li>SanGo tự cấp chứng chỉ SSL, website hoạt động sau 5–30 phút.</li>
      </ol>
    </div>
  );
}
