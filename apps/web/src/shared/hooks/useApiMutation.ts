import { useMutation, useQueryClient, type QueryKey, type UseMutationResult } from '@tanstack/react-query';
import { useToast } from '../ui/Toast';

interface Options<TData> {
  /** Thông báo khi thành công (chuỗi hoặc hàm từ kết quả) */
  success?: string | ((data: TData) => string);
  /** Các khoá cache cần làm mới sau khi thành công */
  invalidate?: QueryKey[];
  onSuccess?: (data: TData) => void;
}

/** useMutation + toast lỗi/thành công + làm mới cache: dùng cho mọi thao tác ghi */
export function useApiMutation<TData, TVariables = void>(
  fn: (variables: TVariables) => Promise<TData>,
  { success, invalidate = [], onSuccess }: Options<TData> = {},
): UseMutationResult<TData, Error, TVariables> {
  const toast = useToast();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => {
      for (const key of invalidate) void queryClient.invalidateQueries({ queryKey: key });
      const message = typeof success === 'function' ? success(data) : success;
      if (message) toast.success(message);
      onSuccess?.(data);
    },
    onError: (error) => {
      toast.error(error);
    },
  });
}
