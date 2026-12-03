/** Lỗi nghiệp vụ có mã HTTP – được error-handler chuyển thành JSON { error } */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

// Khai báo dạng function (trả về never) để TypeScript thu hẹp kiểu sau lệnh gọi
export function badRequest(message: string): never {
  throw new HttpError(400, message);
}

export function unauthorized(message = 'Vui lòng đăng nhập'): never {
  throw new HttpError(401, message);
}

export function forbidden(message = 'Bạn không có quyền thực hiện thao tác này'): never {
  throw new HttpError(403, message);
}

export function notFound(message = 'Không tìm thấy'): never {
  throw new HttpError(404, message);
}

export function tooManyRequests(message: string): never {
  throw new HttpError(429, message);
}
