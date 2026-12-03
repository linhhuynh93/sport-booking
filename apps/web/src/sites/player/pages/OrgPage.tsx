import { ArrowLeft, Building2, Mail, MessageCircle, Phone, type LucideIcon, Warehouse } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMeta } from '@/shared/hooks/useMeta';
import { EmptyState } from '@/shared/ui/EmptyState';
import { CourtLines } from '@/shared/ui/Logo';
import { OrgMark } from '@/shared/ui/OrgMark';
import { Loading } from '@/shared/ui/Spinner';
import { ChipGroup } from '@/shared/ui/Tabs';
import { playerApi, playerKeys } from '../api';
import { useSiteOrg } from '../components/SiteBrand';
import { VenueCard } from '../components/VenueCard';

const ALL = 'all';

/** Trang của 1 tổ chức: /o/:slug trên SanGo, hoặc trang chủ của website riêng */
export function OrgPage() {
  const site = useSiteOrg();
  const slug = useParams().slug ?? site?.slug ?? '';
  const { sport } = useMeta();
  const [sportFilter, setSportFilter] = useState(ALL);
  const { data, isLoading } = useQuery({
    queryKey: playerKeys.org(slug),
    queryFn: () => playerApi.org(slug),
  });

  if (isLoading) return <Loading />;
  if (!data) return <EmptyState icon={Building2} text="Không tìm thấy tổ chức" />;

  const { org, venues } = data;
  const shown = sportFilter === ALL ? venues : venues.filter((v) => v.sports.includes(sportFilter));
  const contacts = [
    org.phone && { href: `tel:${org.phone}`, label: org.phone, icon: Phone },
    org.email && { href: `mailto:${org.email}`, label: org.email, icon: Mail },
    org.facebook && {
      href: `https://${org.facebook.replace(/^https?:\/\//, '')}`,
      label: 'Facebook',
      icon: MessageCircle,
    },
  ].filter((c): c is { href: string; label: string; icon: LucideIcon } => Boolean(c));

  return (
    <>
      <section className="org-hero" style={{ background: org.brand_color }}>
        <CourtLines />
        <div className="container">
          {!site && (
            <Link to="/" className="small icon-text" style={{ color: '#ffffffcc' }}>
              <ArrowLeft size={14} /> SanGo
            </Link>
          )}
          <div style={{ marginTop: 12 }}>
            <OrgMark name={org.name} color="rgba(255,255,255,0.16)" />
          </div>
          <h1>{org.name}</h1>
          {org.tagline && <p>{org.tagline}</p>}
          <div className="org-stats">
            <span>
              <b>{venues.length}</b> cụm sân
            </span>
            <span>
              <b>{data.court_count}</b> sân
            </span>
            <span>{data.sports.map((s) => sport(s).short).join(' · ')}</span>
          </div>
          {contacts.length > 0 && (
            <div className="row" style={{ marginTop: 14 }}>
              {contacts.map((c) => (
                <a key={c.href} href={c.href} className="btn secondary sm" target="_blank" rel="noreferrer">
                  <c.icon size={15} /> {c.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="container page">
        {org.description && (
          <p className="muted" style={{ maxWidth: 760 }}>
            {org.description}
          </p>
        )}
        <div className="row between" style={{ margin: '10px 0 14px' }}>
          <h2 style={{ margin: 0 }}>Hệ thống sân</h2>
          {data.sports.length > 1 && (
            <ChipGroup
              items={[
                { value: ALL, label: 'Tất cả' },
                ...data.sports.map((s) => ({ value: s, label: sport(s).short })),
              ]}
              value={sportFilter}
              onChange={setSportFilter}
            />
          )}
        </div>
        {shown.length === 0 && <EmptyState icon={Warehouse} text="Chưa có sân nào đang mở đặt" />}
        <div className="venue-grid">
          {shown.map((v) => (
            <VenueCard key={v.id} venue={v} />
          ))}
        </div>
      </div>
    </>
  );
}
