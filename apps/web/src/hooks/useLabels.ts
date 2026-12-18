import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  EDITABLE_ENQUIRY_STATUSES,
  ENQUIRY_STATUSES,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  MEASUREMENT_CATEGORIES,
} from '@woodcraft/shared-constants';
import { LENGTH_UNITS } from '@woodcraft/business-rules';

/** Translated option lists for selects. */
export function useOptions() {
  const { t, i18n } = useTranslation();
  return useMemo(
    () => ({
      projectTypes: PROJECT_TYPES.map((v) => ({ value: v, label: t(`enums.projectType.${v}`) })),
      projectStatuses: PROJECT_STATUSES.map((v) => ({ value: v, label: t(`enums.projectStatus.${v}`) })),
      enquiryStatuses: ENQUIRY_STATUSES.map((v) => ({ value: v, label: t(`enums.enquiryStatus.${v}`) })),
      editableEnquiryStatuses: EDITABLE_ENQUIRY_STATUSES.map((v) => ({ value: v, label: t(`enums.enquiryStatus.${v}`) })),
      measurementCategories: MEASUREMENT_CATEGORIES.map((v) => ({ value: v, label: t(`enums.measurementCategory.${v}`) })),
      lengthUnits: LENGTH_UNITS.map((v) => ({ value: v, label: t(`measurements.units.${v}`) })),
      enquirySources: (['PHONE', 'WALK_IN', 'WHATSAPP', 'REFERRAL', 'WEB', 'APP'] as const).map((v) => ({
        value: v,
        label: t(`enquiries.sources.${v}`),
      })),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language],
  );
}
