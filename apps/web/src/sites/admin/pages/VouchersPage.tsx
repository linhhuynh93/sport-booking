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
import { adminApi, adminKeys } from '../api';

export function VouchersPage() {
  const confirm = useConfirm();
  const [creating, setCreating] = useState(false);
  const { data = [], isLoading } = useQuery({ queryKey: adminKeys.vouchers, queryFn: adminApi.vouchers });
  const toggle = useApiMutation(
    ({ id, active }: { id: number; active: boolean }) => adminApi.toggleVoucher(id, active),
    {
      invalidate: [adminKeys.vouchers],
    },
  );

  return (
    <>
      <PageHeader title="Mã giảm giá">
        <Button
          onClick={() => {
            setCreating(true);
          }}
        >
          + Mã toàn sàn
        </Button>
      </PageHeader>
      <p className="muted small">
        Mã toàn sàn dùng được ở mọi cụm sân. Danh sách gồm cả mã riêng do chủ sân tạo.
      </p>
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
          onSubmit={adminApi.createVoucher}
          invalidate={[adminKeys.vouchers]}
          onClose={() => {
            setCreating(false);
          }}
        />
      )}
    </>
  );
}
