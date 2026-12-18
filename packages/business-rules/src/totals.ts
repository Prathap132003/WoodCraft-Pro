import { divRound, paiseToRupees, toPaise, toScaled } from './money';

/**
 * Client-side PREVIEW of quotation/invoice totals. The authoritative
 * numbers are computed by `private.compute_totals` in the database; this
 * mirrors that formula exactly so the preview never disagrees:
 *
 *   amount         = round(qty × rate, 2)
 *   items_subtotal = Σ amount
 *   subtotal       = items_subtotal + labour + transport + additional
 *   taxable        = subtotal − discount        (discount ≤ subtotal)
 *   tax            = round(taxable × tax_rate / 100, 2)
 *   grand_total    = taxable + tax
 */
export interface LineItemInput {
  quantity: number | string;
  rate: number | string;
}

export interface ChargesInput {
  labourCharges?: number | string;
  transportCharges?: number | string;
  additionalCharges?: number | string;
  discountAmount?: number | string;
  taxRate?: number | string;
}

export interface Totals {
  lineAmounts: number[];
  itemsSubtotal: number;
  subtotal: number;
  taxableAmount: number;
  taxAmount: number;
  grandTotal: number;
  /** Set when the inputs would be rejected by the server. */
  error?: 'DISCOUNT_EXCEEDS_SUBTOTAL' | 'NEGATIVE_VALUE' | 'INVALID_TAX_RATE';
}

/** round(qty × rate, 2) in paise. qty has 3 decimals, rate 2. */
export function lineAmountPaise(quantity: number | string, rate: number | string): bigint {
  const qtyMilli = toScaled(quantity, 3);
  const ratePaise = toPaise(rate);
  return divRound(qtyMilli * ratePaise, 1000n);
}

export function calculateTotals(items: LineItemInput[], charges: ChargesInput = {}): Totals {
  const amounts = items.map((i) => lineAmountPaise(i.quantity || 0, i.rate || 0));
  const itemsSubtotal = amounts.reduce((a, b) => a + b, 0n);
  const labour = toPaise(charges.labourCharges || 0);
  const transport = toPaise(charges.transportCharges || 0);
  const additional = toPaise(charges.additionalCharges || 0);
  const discount = toPaise(charges.discountAmount || 0);
  const taxRateBp = toScaled(charges.taxRate || 0, 2); // hundredths of a percent

  let error: Totals['error'];
  if ([labour, transport, additional, discount].some((v) => v < 0n) || amounts.some((a) => a < 0n)) {
    error = 'NEGATIVE_VALUE';
  } else if (taxRateBp < 0n || taxRateBp > 10000n) {
    error = 'INVALID_TAX_RATE';
  }

  const subtotal = itemsSubtotal + labour + transport + additional;
  if (!error && discount > subtotal) error = 'DISCOUNT_EXCEEDS_SUBTOTAL';
  const taxable = subtotal - discount;
  const tax = divRound(taxable * taxRateBp, 10000n);

  return {
    lineAmounts: amounts.map(paiseToRupees),
    itemsSubtotal: paiseToRupees(itemsSubtotal),
    subtotal: paiseToRupees(subtotal),
    taxableAmount: paiseToRupees(taxable),
    taxAmount: paiseToRupees(tax),
    grandTotal: paiseToRupees(taxable + tax),
    ...(error ? { error } : {}),
  };
}

/** Outstanding balance after payments and refunds/adjustments. */
export function outstandingAmount(grandTotal: number, payments: number[], adjustments: number[] = []): number {
  const paid = payments.reduce((a, p) => a + toPaise(p), 0n) - adjustments.reduce((a, p) => a + toPaise(p), 0n);
  return paiseToRupees(toPaise(grandTotal) - paid);
}
