import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@woodcraft/shared-services';
import { toast } from '@/stores/toast';

/**
 * useMutation with consistent success/error toasts and cache invalidation.
 * Server validation messages (our RPC errors) are shown verbatim; other
 * errors fall back to a translated generic message.
 */
export function useAppMutation<TVars, TResult>(
  fn: (vars: TVars) => Promise<TResult>,
  opts: {
    invalidate?: QueryKey[];
    success?: string | false;
    onSuccess?: (result: TResult, vars: TVars) => void;
  } = {},
) {
  const qc = useQueryClient();
  const { t } = useTranslation();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (result, vars) => {
      await Promise.all((opts.invalidate ?? []).map((key) => qc.invalidateQueries({ queryKey: key })));
      if (opts.success !== false) toast.success(opts.success ?? t('common.savedSuccess'));
      opts.onSuccess?.(result, vars);
    },
    onError: (error) => {
      const e = toAppError(error);
      const showServerMessage = e.code === 'VALIDATION' || e.code === 'CONFLICT' || e.code === 'AUTH';
      toast.error(showServerMessage ? e.message : t(e.i18nKey));
    },
  });
}
