import type { AddonInput, OwnerVenue, VenueAddon } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatMoney } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { Modal } from '@/shared/ui/Modal';
import { ownerApi, ownerKeys } from '../api';

const EMPTY: AddonInput = { name: '', price: 0, active: true };

/** Dịch vụ bán thêm của 1 cụm sân (thuê vợt, nước, trọng tài…) */
export function AddonsModal({ venue, onClose }: { venue: OwnerVenue; onClose: () => void }) {
  const { settings } = useMeta();
  const confirm = useConfirm();
  const key = ownerKeys.addons(venue.id);
  const { data = [], isLoading } = useQuery({ queryKey: key, queryFn: () => ownerApi.addons(venue.id) });
  const [form, setForm] = useState<AddonInput>(EMPTY);
  const create = useApiMutation(() => ownerApi.createAddon(venue.id, form), {
    success: 'Đã thêm dịch vụ',
    invalidate: [key],
    onSuccess: () => {
      setForm(EMPTY);
    },
  });
  const toggle = useApiMutation((a: VenueAddon) => ownerApi.updateAddon(a.id, { ...a, active: !a.active }), {
    invalidate: [key],
  });

  return (
    <Modal title={`Dịch vụ bán thêm – ${venue.name}`} onClose={onClose} wide>
      <p className="small muted" style={{ marginTop: 0 }}>
        Người chơi chọn thêm khi đặt sân online. Tiền dịch vụ cộng vào đơn; sàn thu{' '}
        {settings.addon_commission_rate}% trên phần bán thêm.
      </p>
      {isLoading && <Loading />}
      <div className="table-wrap">
        <table className="table">
          <tbody>
            {data.map((a) => (
              <tr key={a.id}>
                <td>
                  <b>{a.name}</b>
                </td>
                <td className="right num">{formatMoney(a.price)}</td>
                <td>{a.active ? <Badge tone="green">Đang bán</Badge> : <Badge>Tạm ngưng</Badge>}</td>
                <td className="right">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      void confirm({
                        title: a.active ? `Ngưng bán "${a.name}"?` : `Bán lại "${a.name}"?`,
                        message: a.active ? 'Người chơi sẽ không chọn được dịch vụ này khi đặt sân.' : '',
                        confirmText: a.active ? 'Ngưng bán' : 'Bán lại',
                        danger: a.active,
                      }).then((ok) => {
                        if (ok) toggle.mutate(a);
                      });
                    }}
                  >
                    {a.active ? 'Ngưng' : 'Bán lại'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form
        className="row nowrap"
        style={{ marginTop: 14, alignItems: 'flex-end' }}
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
      >
        <TextInput
          placeholder="Tên dịch vụ, VD: Thuê vợt"
          value={form.name}
          onChange={(e) => {
            setForm({ ...form, name: e.target.value });
          }}
        />
        <TextInput
          type="number"
          min={1000}
          step={1000}
          placeholder="Giá"
          style={{ maxWidth: 140 }}
          value={form.price || ''}
          onChange={(e) => {
            setForm({ ...form, price: Number(e.target.value) });
          }}
        />
        <Button type="submit" loading={create.isPending}>
          Thêm
        </Button>
      </form>
    </Modal>
  );
}
