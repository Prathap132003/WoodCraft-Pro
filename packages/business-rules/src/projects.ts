export const PROJECT_STATUS_FLOW = [
  'ENQUIRY',
  'PLANNING',
  'MEASUREMENT',
  'QUOTATION',
  'APPROVED',
  'MATERIAL_PROCUREMENT',
  'IN_PROGRESS',
  'INSTALLATION',
  'COMPLETED',
] as const;

export type FlowStatus = (typeof PROJECT_STATUS_FLOW)[number];

/** Position of a status on the delivery timeline (CANCELLED → -1). */
export function projectStage(status: string): number {
  return PROJECT_STATUS_FLOW.indexOf(status as FlowStatus);
}

export function isProjectActive(status: string): boolean {
  return !['ENQUIRY', 'COMPLETED', 'CANCELLED'].includes(status);
}

/** A SENT quotation past its expiry date is shown as expired even before the server marks it. */
export function effectiveQuotationStatus(status: string, expiryDate: string, today = new Date()): string {
  if (status !== 'SENT') return status;
  const todayIso = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  return expiryDate < todayIso ? 'EXPIRED' : status;
}

export function isOverdue(dueDate: string | null | undefined, outstanding: number, today = new Date()): boolean {
  if (!dueDate || outstanding <= 0) return false;
  const todayIso = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  return dueDate < todayIso;
}
