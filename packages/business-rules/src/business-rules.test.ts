import { describe, expect, it } from 'vitest';
import {
  area,
  areaSqm,
  calculateTotals,
  convertLength,
  effectiveQuotationStatus,
  formatFeetInches,
  fromMillimetres,
  lineAmountPaise,
  outstandingAmount,
  parseFeetInches,
  sqftToSqm,
  sqmToSqft,
  toMillimetres,
  toScaled,
} from './index';

describe('decimal helpers', () => {
  it('scales decimals with half-away-from-zero rounding', () => {
    expect(toScaled('1000.10', 2)).toBe(100010n);
    expect(toScaled(2.5, 3)).toBe(2500n);
    expect(toScaled('0.005', 2)).toBe(1n);
    expect(toScaled('-0.005', 2)).toBe(-1n);
    expect(toScaled(0.1 + 0.2, 2)).toBe(30n);
  });

  it('rejects garbage', () => {
    expect(() => toScaled('12abc', 2)).toThrow(RangeError);
  });
});

describe('quotation totals (mirror of private.compute_totals)', () => {
  it('matches the database fixture exactly', () => {
    // Same inputs as supabase/tests/database: 2500.25 / 3000.25 / 2900.25 / 522.05 / 3422.30
    const t = calculateTotals([{ quantity: 2.5, rate: 1000.1 }], {
      labourCharges: 500,
      discountAmount: 100,
      taxRate: 18,
    });
    expect(t).toEqual({
      lineAmounts: [2500.25],
      itemsSubtotal: 2500.25,
      subtotal: 3000.25,
      taxableAmount: 2900.25,
      taxAmount: 522.05,
      grandTotal: 3422.3,
    });
  });

  it('rounds each line before summing', () => {
    expect(lineAmountPaise(0.333, 10)).toBe(333n); // 3.33
    const t = calculateTotals([
      { quantity: 0.333, rate: 10 },
      { quantity: 0.333, rate: 10 },
      { quantity: 0.334, rate: 10 },
    ]);
    expect(t.itemsSubtotal).toBe(10);
  });

  it('avoids floating point drift on typical INR amounts', () => {
    const t = calculateTotals(
      [
        { quantity: 3, rate: 1450.35 },
        { quantity: 12.5, rate: 89.9 },
      ],
      { transportCharges: 750.5, taxRate: 18 },
    );
    expect(t.itemsSubtotal).toBe(5474.8); // 4351.05 + 1123.75
    expect(t.subtotal).toBe(6225.3);
    expect(t.taxAmount).toBe(1120.55); // 1120.554 → 1120.55
    expect(t.grandTotal).toBe(7345.85);
  });

  it('flags a discount larger than the subtotal', () => {
    expect(calculateTotals([{ quantity: 1, rate: 100 }], { discountAmount: 5000 }).error).toBe(
      'DISCOUNT_EXCEEDS_SUBTOTAL',
    );
  });

  it('flags an invalid tax rate', () => {
    expect(calculateTotals([{ quantity: 1, rate: 100 }], { taxRate: 120 }).error).toBe('INVALID_TAX_RATE');
  });

  it('computes outstanding after payments and refunds', () => {
    expect(outstandingAmount(3422.3, [1000], [200])).toBe(2622.3);
  });
});

describe('measurement conversions', () => {
  it('uses the exact definitions', () => {
    expect(toMillimetres(1, 'ft')).toBe(304.8);
    expect(toMillimetres(1, 'in')).toBe(25.4);
    expect(convertLength(1, 'ft', 'in')).toBe(12);
    expect(sqftToSqm(1, 8)).toBe(0.09290304);
  });

  it('round-trips display units without changing the stored base value', () => {
    const stored = toMillimetres(7, 'ft'); // 2133.6 mm
    for (const unit of ['ft', 'in', 'mm', 'cm', 'm'] as const) {
      const shown = fromMillimetres(stored, unit, 6);
      expect(toMillimetres(shown, unit)).toBeCloseTo(stored, 3);
    }
    expect(stored).toBe(2133.6);
  });

  it('computes area like the database generated column', () => {
    // 7ft × 3ft door, 2 pcs = 42 sq ft
    const w = toMillimetres(3, 'ft');
    const h = toMillimetres(7, 'ft');
    expect(areaSqm(w, h, 2)).toBeCloseTo(3.901928, 6);
    expect(area(w, h, 2, 'sqft')).toBe(42);
    expect(sqmToSqft(areaSqm(w, h, 2))).toBe(42);
  });

  it('parses and formats feet-inches', () => {
    expect(parseFeetInches(`5' 6"`)).toBe(1676.4);
    expect(parseFeetInches('5ft 6in')).toBe(1676.4);
    expect(parseFeetInches('7')).toBeNull();
    expect(parseFeetInches(`5' 13"`)).toBeNull();
    expect(formatFeetInches(1676.4)).toBe(`5' 6"`);
    expect(formatFeetInches(2133.6)).toBe(`7'`);
    expect(formatFeetInches(toMillimetres(30.5, 'in'))).toBe(`2' 6.5"`);
  });
});

describe('quotation status', () => {
  it('shows an overdue sent quotation as expired', () => {
    const today = new Date('2026-12-18T10:00:00');
    expect(effectiveQuotationStatus('SENT', '2026-12-17', today)).toBe('EXPIRED');
    expect(effectiveQuotationStatus('SENT', '2026-12-18', today)).toBe('SENT');
    expect(effectiveQuotationStatus('APPROVED', '2020-01-01', today)).toBe('APPROVED');
  });
});
