import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { Loading } from '@/shared/ui/Spinner';
import { VoucherFormModal } from '@/shared/vouchers/VoucherFormModal';
import { voucherToggleConfirm } from '@/shared/vouchers/voucher-confirm';
import { VoucherTable } from '@/shared/vouchers/VoucherTable';
import { ownerApi, ownerKeys } from '../api';
import { useOwnerVenues } from '../components/useOwnerVenues';

export function VouchersPage() {
  const { venues } = useOwnerVenues();
  const confirm = useConfirm();
  const [creating, setCreating] = useState(false);
  const { data = [], isLoading } = useQuery({ queryKey: ownerKeys.vouchers, queryFn: ownerApi.vouchers });
  const toggle = useApiMutation(
    ({ id, active }: { id: number; active: boolean }) => ownerApi.toggleVoucher(id, active),
    {
      invalidate: [ownerKeys.vouchers],
    },
  );

  return (
    <>
      <PageHeader title="Mã giảm giá">
        <Button
          disabled={!venues.length}
          onClick={() => {
            setCreating(true);
          }}
        >
          + Tạo mã
        </Button>
      </PageHeader>
      <p className="muted small">Mã của bạn chỉ áp dụng cho cụm sân đã chọn. Tiền giảm do chủ sân chịu.</p>
      <div className="card">
        {isLoading ? (
          <Loading />
        ) : (
          <VoucherTable
            vouchers={data}
            onToggle={(v) => {
              void confirm(voucherToggleConfirm(v)).then((ok) => {
                if (ok) toggle.mutate({ id: v.id, active: !v.active });
              });
            }}
          />
        )}
      </div>
      {creating && (
        <VoucherFormModal
          venues={venues}
          onSubmit={ownerApi.createVoucher}
          invalidate={[ownerKeys.vouchers]}
          onClose={() => {
            setCreating(false);
          }}
        />
      )}
    </>
  );
}
