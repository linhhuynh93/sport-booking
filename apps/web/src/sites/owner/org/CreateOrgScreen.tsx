import type { OrgInput } from '@sango/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { orgStorage } from '@/shared/api/http';
import { queryKeys } from '@/shared/api/common';
import { useAuth } from '@/shared/auth/AuthProvider';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { Button } from '@/shared/ui/Button';
import { Wordmark } from '@/shared/ui/Logo';
import { Modal } from '@/shared/ui/Modal';
import { ownerApi, ownerKeys } from '../api';
import { EMPTY_ORG, OrgForm } from './OrgForm';

/** Tạo tổ chức (dùng cho lần đầu và khi thêm tổ chức mới) */
export function CreateOrgForm({ onCreated }: { onCreated: (id: number) => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<OrgInput>(EMPTY_ORG);
  const create = useApiMutation(() => ownerApi.createOrg(form), {
    success: 'Đã tạo tổ chức',
    onSuccess: ({ id }) => {
      orgStorage.set(id);
      void queryClient.invalidateQueries({ queryKey: ownerKeys.orgs });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me });
      onCreated(id);
    },
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        create.mutate();
      }}
    >
      <OrgForm value={form} onChange={setForm} />
      <Button type="submit" block loading={create.isPending}>
        Tạo tổ chức
      </Button>
    </form>
  );
}

export function CreateOrgModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Tạo tổ chức mới" onClose={onClose} wide>
      <p className="small muted">
        Mỗi tổ chức có cụm sân, nhân sự, mã giảm giá, đối soát và website riêng. Bạn sẽ là chủ của tổ chức
        mới.
      </p>
      <CreateOrgForm
        onCreated={() => {
          onClose();
          window.location.assign('/');
        }}
      />
    </Modal>
  );
}

/** Màn hình khi tài khoản chưa thuộc tổ chức nào */
export function CreateOrgScreen() {
  const { user, signOut } = useAuth();
  const canCreate = user?.role === 'owner' || user?.role === 'admin';
  return (
    <div className="auth-page" style={{ gridTemplateColumns: '1fr' }}>
      <div className="auth-main">
        <div className="auth-box" style={{ maxWidth: 640 }}>
          <Wordmark />
          {canCreate ? (
            <>
              <h2>Tạo tổ chức của bạn</h2>
              <p className="muted small">
                Tổ chức là thương hiệu sở hữu các cụm sân. Bạn có thể mời quản lý, nhân viên và có website đặt
                sân riêng.
              </p>
              <CreateOrgForm onCreated={() => window.location.reload()} />
            </>
          ) : (
            <>
              <h2>Chưa thuộc tổ chức nào</h2>
              <p className="muted">
                Tài khoản <b>{user?.name}</b> chưa được thêm vào tổ chức chủ sân nào. Hãy nhờ chủ sân thêm số
                điện thoại <b>{user?.phone}</b> vào mục Thành viên.
              </p>
            </>
          )}
          <Button variant="ghost" block style={{ marginTop: 10 }} onClick={() => void signOut()}>
            Đăng xuất
          </Button>
        </div>
      </div>
    </div>
  );
}
