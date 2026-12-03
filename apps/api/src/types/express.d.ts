import type { OrgContext } from '../modules/owner/org-context.js';
import type { UserRow } from '../modules/users/users.repository.js';

declare global {
  namespace Express {
    interface Request {
      /** Người dùng đã đăng nhập (gắn bởi middleware attachUser) */
      user?: UserRow;
      token?: string;
      /** Tổ chức đang làm việc (gắn bởi orgContext cho /owner/*) */
      orgContext?: OrgContext;
    }
  }
}

export {};
