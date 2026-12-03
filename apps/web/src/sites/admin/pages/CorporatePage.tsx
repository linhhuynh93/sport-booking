import type { CorporateAccount, CorporateInput } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, Plus, Trash2, UserPlus, Wallet } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatDate } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Field, Select, TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { Modal } from '@/shared/ui/Modal';
import { adminApi, adminKeys } from '../api';

/** Gói doanh nghiệp: công ty nạp quỹ, nhân viên đặt sân trừ vào quỹ */
export function CorporatePage() {
  const { settings } = useMeta();
  const [editing, setEditing] = useState<CorporateAccount | 'new' | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  const { data = [], isLoading } = useQuery({ queryKey: adminKeys.corporates, queryFn: adminApi.corporates });

  return (
    <>
      <PageHeader
        title="Gói doanh nghiệp"
        sub={`Công ty nạp quỹ đặt sân cho nhân viên. Phí quản lý ${String(settings.corporate_fee_rate)}% mỗi lần nạp.`}
      >
        <Button
          onClick={() => {
            setEditing('new');
          }}
        >
          <Plus size={17} /> Thêm doanh nghiệp
        </Button>
      </PageHeader>
      <div className="card table-card">
        {isLoading && <Loading />}
        {!isLoading && data.length === 0 && <EmptyState icon={Briefcase} text="Chưa có doanh nghiệp nào" />}
        {data.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Doanh nghiệp</th>
                  <th>Liên hệ</th>
                  <th className="right">Nhân viên</th>
                  <th className="right">Đã chi</th>
                  <th className="right">Số dư</th>
                  <th>Trạng thái</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.map((c) => (
                  <tr key={c.id}>
                    <td style={{ minWidth: 220 }}>
                      <b>{c.name}</b>
                      <div className="tiny faint">MST {c.tax_code || '—'}</div>
                    </td>
                    <td className="small">
                      {c.contact_name}
                      <div className="faint">{c.contact_phone}</div>
                    </td>
                    <td className="right num">{c.member_count}</td>
                    <td className="right num nowrap">{formatMoney(c.spent)}</td>
                    <td className="right num nowrap">
                      <b>{formatMoney(c.credit)}</b>
                    </td>
                    <td>
                      {c.status === 'active' ? (
                        <Badge tone="green">Hoạt động</Badge>
                      ) : (
                        <Badge tone="red">Tạm dừng</Badge>
                      )}
                    </td>
                    <td className="right nowrap">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setViewing(c.id);
                        }}
                      >
                        Chi tiết
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditing(c);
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
        <CorporateFormModal
          account={editing === 'new' ? undefined : editing}
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
      {viewing !== null && (
        <CorporateDetailModal
          id={viewing}
          onClose={() => {
            setViewing(null);
          }}
        />
      )}
    </>
  );
}

function CorporateFormModal({ account, onClose }: { account?: CorporateAccount; onClose: () => void }) {
  const confirm = useConfirm();
  const [form, setForm] = useState<CorporateInput>(
    account
      ? {
          name: account.name,
          tax_code: account.tax_code,
          contact_name: account.contact_name,
          contact_phone: account.contact_phone,
          email: account.email,
          status: account.status,
        }
      : { name: '', tax_code: '', contact_name: '', contact_phone: '', email: '', status: 'active' },
  );
  const save = useApiMutation(
    async () => {
      if (account) await adminApi.updateCorporate(account.id, form);
      else await adminApi.createCorporate(form);
    },
    { success: 'Đã lưu doanh nghiệp', invalidate: [adminKeys.corporates], onSuccess: onClose },
  );
  const set = <K extends keyof CorporateInput>(key: K, value: CorporateInput[K]): void => {
    setForm({ ...form, [key]: value });
  };
  const submit = (): void => {
    if (account?.status === 'active' && form.status === 'suspended') {
      void confirm({
        title: `Tạm dừng ${account.name}?`,
        message: 'Nhân viên sẽ không đặt sân bằng quỹ doanh nghiệp được nữa (số dư vẫn được giữ).',
        confirmText: 'Tạm dừng',
        danger: true,
      }).then((ok) => {
        if (ok) save.mutate();
      });
      return;
    }
    save.mutate();
  };
  return (
    <Modal
      title={account ? 'Sửa doanh nghiệp' : 'Thêm doanh nghiệp'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            Lưu
          </Button>
        </>
      }
    >
      <Field label="Tên doanh nghiệp">
        <TextInput
          value={form.name}
          onChange={(e) => {
            set('name', e.target.value);
          }}
        />
      </Field>
      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Mã số thuế">
          <TextInput
            value={form.tax_code}
            onChange={(e) => {
              set('tax_code', e.target.value);
            }}
          />
        </Field>
        <Field label="Email hoá đơn">
          <TextInput
            type="email"
            value={form.email}
            onChange={(e) => {
              set('email', e.target.value);
            }}
          />
        </Field>
        <Field label="Người liên hệ">
          <TextInput
            value={form.contact_name}
            onChange={(e) => {
              set('contact_name', e.target.value);
            }}
          />
        </Field>
        <Field label="SĐT liên hệ">
          <TextInput
            inputMode="tel"
            value={form.contact_phone}
            onChange={(e) => {
              set('contact_phone', e.target.value);
            }}
          />
        </Field>
      </div>
      <Field label="Trạng thái">
        <Select
          value={form.status}
          onChange={(e) => {
            set('status', e.target.value as CorporateInput['status']);
          }}
        >
          <option value="active">Hoạt động</option>
          <option value="suspended">Tạm dừng</option>
        </Select>
      </Field>
    </Modal>
  );
}

function CorporateDetailModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { settings } = useMeta();
  const confirm = useConfirm();
  const [amount, setAmount] = useState(5_000_000);
  const [note, setNote] = useState('');
  const [phone, setPhone] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: adminKeys.corporate(id),
    queryFn: () => adminApi.corporate(id),
  });
  const invalidate = [adminKeys.corporate(id), adminKeys.corporates];
  const topup = useApiMutation(() => adminApi.topupCorporate(id, amount, note), {
    success: 'Đã nạp quỹ',
    invalidate,
    onSuccess: () => {
      setNote('');
    },
  });
  const addMember = useApiMutation(() => adminApi.addCorporateMember(id, phone), {
    success: 'Đã thêm nhân viên',
    invalidate,
    onSuccess: () => {
      setPhone('');
    },
  });
  const removeMember = useApiMutation((userId: number) => adminApi.removeCorporateMember(id, userId), {
    success: 'Đã gỡ nhân viên',
    invalidate,
  });
  const fee = Math.round((amount * settings.corporate_fee_rate) / 100);

  return (
    <Modal title={data?.name ?? 'Doanh nghiệp'} onClose={onClose} wide>
      {isLoading || !data ? (
        <Loading />
      ) : (
        <div className="grid grid-2" style={{ alignItems: 'start' }}>
          <div>
            <h4 className="icon-text" style={{ marginTop: 0 }}>
              <Wallet size={16} /> Quỹ: {formatMoney(data.credit)}
            </h4>
            <div className="row" style={{ alignItems: 'flex-end' }}>
              <Field label="Số tiền nạp">
                <TextInput
                  type="number"
                  min={100000}
                  step={100000}
                  value={amount}
                  onChange={(e) => {
                    setAmount(Number(e.target.value));
                  }}
                />
              </Field>
              <Field label="Ghi chú">
                <TextInput
                  value={note}
                  placeholder="Chuyển khoản UNC…"
                  onChange={(e) => {
                    setNote(e.target.value);
                  }}
                />
              </Field>
            </div>
            <Button
              size="sm"
              loading={topup.isPending}
              disabled={amount <= 0}
              onClick={() => {
                void confirm({
                  title: `Nạp ${formatMoney(amount)} cho ${data.name}?`,
                  message: `Xác nhận đã nhận tiền chuyển khoản. Phí quản lý ${formatMoney(fee)} (${String(settings.corporate_fee_rate)}%) ghi vào doanh thu sàn.`,
                  confirmText: 'Xác nhận nạp',
                }).then((ok) => {
                  if (ok) topup.mutate();
                });
              }}
            >
              Nạp quỹ
            </Button>
            <h4>Lịch sử nạp</h4>
            {data.topups.length === 0 && <p className="small faint">Chưa nạp lần nào.</p>}
            {data.topups.map((t) => (
              <div key={t.id} className="list-row split small">
                <span>
                  {formatDate(t.created_at)} <span className="faint">{t.note}</span>
                </span>
                <span className="num">
                  +{formatMoney(t.amount)} <span className="tiny faint">(phí {formatMoney(t.fee)})</span>
                </span>
              </div>
            ))}
          </div>
          <div>
            <h4 style={{ marginTop: 0 }}>Nhân viên được dùng quỹ ({data.members.length})</h4>
            <div className="row" style={{ alignItems: 'flex-end' }}>
              <Field label="SĐT nhân viên">
                <TextInput
                  inputMode="tel"
                  value={phone}
                  placeholder="09xxxxxxxx"
                  onChange={(e) => {
                    setPhone(e.target.value);
                  }}
                />
              </Field>
              <Button
                size="sm"
                loading={addMember.isPending}
                disabled={!phone}
                onClick={() => {
                  addMember.mutate();
                }}
                style={{ marginBottom: 14 }}
              >
                <UserPlus size={15} /> Thêm
              </Button>
            </div>
            {data.members.map((m) => (
              <div key={m.user_id} className="list-row split small">
                <span>
                  <b>{m.name}</b> <span className="faint">{m.phone}</span>
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Gỡ"
                  onClick={() => {
                    void confirm({
                      title: `Gỡ ${m.name} khỏi ${data.name}?`,
                      message: 'Người này sẽ không đặt sân bằng quỹ doanh nghiệp được nữa.',
                      confirmText: 'Gỡ',
                      danger: true,
                    }).then((ok) => {
                      if (ok) removeMember.mutate(m.user_id);
                    });
                  }}
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
