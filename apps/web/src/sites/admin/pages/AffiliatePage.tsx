import type { AffiliateInput, AffiliateProduct } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { Plus, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatMoney } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Field, Select, TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { Modal } from '@/shared/ui/Modal';
import { adminApi, adminKeys } from '../api';

/** Gợi ý dụng cụ thể thao (link tiếp thị liên kết) hiện ở trang cụm sân */
export function AffiliatePage() {
  const { sports } = useMeta();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<AffiliateProduct | 'new' | null>(null);
  const { data = [], isLoading } = useQuery({ queryKey: adminKeys.affiliate, queryFn: adminApi.affiliate });
  const toggle = useApiMutation(
    (p: AffiliateProduct) => adminApi.updateAffiliate(p.id, { ...p, active: !p.active }),
    { invalidate: [adminKeys.affiliate] },
  );
  const clicks = data.reduce((s, p) => s + p.clicks, 0);

  return (
    <>
      <PageHeader
        title="Affiliate dụng cụ"
        sub={`Gợi ý vợt, giày, bóng… ở trang cụm sân, nhận hoa hồng từ sàn TMĐT. Tổng ${String(clicks)} lượt bấm.`}
      >
        <Button
          onClick={() => {
            setEditing('new');
          }}
        >
          <Plus size={17} /> Thêm sản phẩm
        </Button>
      </PageHeader>
      <div className="card table-card">
        {isLoading && <Loading />}
        {!isLoading && data.length === 0 && <EmptyState icon={ShoppingBag} text="Chưa có sản phẩm nào" />}
        {data.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Môn</th>
                  <th className="right">Giá</th>
                  <th className="right">Hoa hồng</th>
                  <th className="right">Lượt bấm</th>
                  <th>Trạng thái</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.map((p) => (
                  <tr key={p.id}>
                    <td style={{ minWidth: 220 }}>
                      <b>{p.name}</b>
                      <div className="tiny faint">{p.merchant}</div>
                    </td>
                    <td className="small">{p.sport ? (sports[p.sport]?.name ?? p.sport) : 'Mọi môn'}</td>
                    <td className="right num nowrap">{formatMoney(p.price)}</td>
                    <td className="right num">{p.commission_rate}%</td>
                    <td className="right num">{p.clicks}</td>
                    <td>{p.active ? <Badge tone="green">Đang hiện</Badge> : <Badge>Đã ẩn</Badge>}</td>
                    <td className="right nowrap">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          void confirm({
                            title: `${p.active ? 'Ẩn' : 'Hiện'} "${p.name}"?`,
                            message: p.active
                              ? 'Sản phẩm sẽ không còn hiện ở trang cụm sân.'
                              : 'Sản phẩm sẽ hiện lại ở trang cụm sân.',
                            confirmText: p.active ? 'Ẩn' : 'Hiện',
                            danger: p.active,
                          }).then((ok) => {
                            if (ok) toggle.mutate(p);
                          });
                        }}
                      >
                        {p.active ? 'Ẩn' : 'Hiện'}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditing(p);
                        }}
                      >
                        Sửa
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {editing && (
        <AffiliateModal
          product={editing === 'new' ? undefined : editing}
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
    </>
  );
}

function AffiliateModal({ product, onClose }: { product?: AffiliateProduct; onClose: () => void }) {
  const { sports } = useMeta();
  const [form, setForm] = useState<AffiliateInput>(
    product
      ? {
          sport: product.sport,
          name: product.name,
          merchant: product.merchant,
          price: product.price,
          url: product.url,
          commission_rate: product.commission_rate,
          active: product.active,
        }
      : {
          sport: null,
          name: '',
          merchant: 'Shopee',
          price: 0,
          url: 'https://',
          commission_rate: 5,
          active: true,
        },
  );
  const save = useApiMutation(
    async () => {
      if (product) await adminApi.updateAffiliate(product.id, form);
      else await adminApi.createAffiliate(form);
    },
    { success: 'Đã lưu sản phẩm', invalidate: [adminKeys.affiliate], onSuccess: onClose },
  );
  const set = <K extends keyof AffiliateInput>(key: K, value: AffiliateInput[K]): void => {
    setForm({ ...form, [key]: value });
  };
  return (
    <Modal
      title={product ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button
            loading={save.isPending}
            onClick={() => {
              save.mutate();
            }}
          >
            Lưu
          </Button>
        </>
      }
    >
      <Field label="Tên sản phẩm">
        <TextInput
          value={form.name}
          onChange={(e) => {
            set('name', e.target.value);
          }}
        />
      </Field>
      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Nơi bán">
          <TextInput
            value={form.merchant}
            onChange={(e) => {
              set('merchant', e.target.value);
            }}
          />
        </Field>
        <Field label="Môn">
          <Select
            value={form.sport ?? ''}
            onChange={(e) => {
              set('sport', e.target.value || null);
            }}
          >
            <option value="">Mọi môn</option>
            {Object.entries(sports).map(([key, s]) => (
              <option key={key} value={key}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Giá (đ)">
          <TextInput
            type="number"
            min={0}
            step={1000}
            value={form.price}
            onChange={(e) => {
              set('price', Number(e.target.value));
            }}
          />
        </Field>
        <Field label="Hoa hồng (%)">
          <TextInput
            type="number"
            min={0}
            max={50}
            value={form.commission_rate}
            onChange={(e) => {
              set('commission_rate', Number(e.target.value));
            }}
          />
        </Field>
      </div>
      <Field label="Link tiếp thị liên kết">
        <TextInput
          type="url"
          value={form.url}
          onChange={(e) => {
            set('url', e.target.value);
          }}
        />
      </Field>
      <label className="check-row">
        <input
          type="checkbox"
          checked={form.active}
          onChange={(e) => {
            set('active', e.target.checked);
          }}
        />
        <span>Hiện ở trang cụm sân</span>
      </label>
    </Modal>
  );
}
