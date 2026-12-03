import type { AuthResponse, PublicUser } from '@sango/shared';
import { badRequest, forbidden, HttpError } from '../../lib/errors.js';
import { hashPassword, randomToken, verifyPassword } from '../../lib/password.js';
import { phoneSchema, textSchema, z } from '../../lib/validation.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { toPublicUser, usersRepository, type UserRow } from '../users/users.repository.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Vui lòng nhập họ tên').max(80),
  phone: phoneSchema,
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự').max(200),
  role: z.enum(['player', 'owner']).default('player'),
  email: textSchema(120),
});

export const loginSchema = z.object({
  phone: z.string().trim().max(20),
  password: z.string().max(200),
});

export const updateProfileSchema = z.object({
  name: textSchema(80),
  email: textSchema(120),
  old_password: z.string().max(200).default(''),
  new_password: z
    .union([z.string().min(6, 'Mật khẩu mới tối thiểu 6 ký tự').max(200), z.literal('')])
    .default(''),
});

async function startSession(user: UserRow): Promise<AuthResponse> {
  const token = randomToken();
  await usersRepository.createSession(token, user.id);
  return { token, user: toPublicUser(user) };
}

export const authService = {
  async register(input: z.infer<typeof registerSchema>): Promise<AuthResponse> {
    if (await usersRepository.findByPhone(input.phone)) badRequest('Số điện thoại đã được đăng ký');
    const id = await usersRepository.create({
      name: input.name,
      phone: input.phone,
      email: input.email || null,
      passwordHash: hashPassword(input.password),
      role: input.role,
    });
    const user = await usersRepository.findById(id);
    if (!user) throw new HttpError(500, 'Không tạo được tài khoản');

    if (input.role === 'owner') {
      await notificationsService.notify(
        id,
        'Chào mừng bạn đến SanGo! 🎉',
        'Hãy tạo cụm sân đầu tiên. Sân sẽ hiển thị cho người chơi sau khi được duyệt.',
        '/owner/venues',
      );
    } else {
      await notificationsService.notify(
        id,
        'Chào mừng bạn đến SanGo! 🎉',
        'Nhập mã SANGO10 để được giảm 10% lần đặt đầu.',
        '/',
      );
    }
    return await startSession(user);
  },

  async login(input: z.infer<typeof loginSchema>): Promise<AuthResponse> {
    const user = await usersRepository.findByPhone(input.phone);
    if (!user || !verifyPassword(input.password, user.password_hash)) {
      return badRequest('Sai số điện thoại hoặc mật khẩu');
    }
    if (user.status === 'locked') forbidden('Tài khoản đã bị khoá, vui lòng liên hệ quản trị');
    return await startSession(user);
  },

  async updateProfile(user: UserRow, input: z.infer<typeof updateProfileSchema>): Promise<PublicUser> {
    if (input.new_password) {
      if (!verifyPassword(input.old_password, user.password_hash)) badRequest('Mật khẩu hiện tại không đúng');
      await usersRepository.updatePassword(user.id, hashPassword(input.new_password));
    }
    await usersRepository.updateProfile(user.id, input.name || user.name, input.email || null);
    return toPublicUser((await usersRepository.findById(user.id)) ?? user);
  },
};
