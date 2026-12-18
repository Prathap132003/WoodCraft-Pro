import { useMemo } from 'react';
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@woodcraft/shared-services';
import { MEASUREMENT_CATEGORIES, PROJECT_STATUSES, PROJECT_TYPES, EDITABLE_ENQUIRY_STATUSES } from '@woodcraft/shared-constants';
import { LENGTH_UNITS } from '@woodcraft/business-rules';
import { toast } from '@/store/toast';
import { useAuth } from '@/store/auth';

/** Mutation with consistent toasts + cache invalidation (mirrors the web hook). */
export function useAppMutation<TVars, TResult>(
  fn: (vars: TVars) => Promise<TResult>,
  opts: { invalidate?: QueryKey[]; success?: string | false; onSuccess?: (r: TResult, v: TVars) => void } = {},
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
      toast.error(['VALIDATION', 'CONFLICT', 'AUTH'].includes(e.code) ? e.message : t(e.i18nKey));
    },
  });
}

export function useMe() {
  return useAuth((s) => s.profile);
}

export function useOptions() {
  const { t, i18n } = useTranslation();
  return useMemo(
    () => ({
      projectTypes: PROJECT_TYPES.map((v) => ({ value: v, label: t(`enums.projectType.${v}`) })),
      projectStatuses: PROJECT_STATUSES.map((v) => ({ value: v, label: t(`enums.projectStatus.${v}`) })),
      editableEnquiryStatuses: EDITABLE_ENQUIRY_STATUSES.map((v) => ({ value: v, label: t(`enums.enquiryStatus.${v}`) })),
      measurementCategories: MEASUREMENT_CATEGORIES.map((v) => ({ value: v, label: t(`enums.measurementCategory.${v}`) })),
      lengthUnits: LENGTH_UNITS.map((v) => ({ value: v, label: t(`measurements.units.${v}`) })),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language],
  );
}
