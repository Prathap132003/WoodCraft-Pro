import { describe, expect, it } from 'vitest';
import { customerSchema, measurementItemSchema, quotationSchema, signupSchema } from './index';

describe('customerSchema', () => {
  it('turns empty optional fields into null', () => {
    const v = customerSchema.parse({ full_name: '  Ravi Kumar ', phone: '', email: '', postal_code: '' });
    expect(v).toMatchObject({ full_name: 'Ravi Kumar', phone: null, email: null, postal_code: null });
  });

  it('rejects malformed phone and pincode with i18n keys', () => {
    const r = customerSchema.safeParse({ full_name: 'Ravi', phone: 'abc', postal_code: '1234' });
    expect(r.success).toBe(false);
    const messages = r.success ? [] : r.error.issues.map((i) => i.message);
    expect(messages).toContain('validation.phone');
    expect(messages).toContain('validation.pincode');
  });
});

describe('signupSchema', () => {
  it('requires letters and digits in passwords', () => {
    expect(signupSchema.safeParse({ fullName: 'Ravi', email: 'r@x.in', password: 'password' }).success).toBe(false);
    expect(signupSchema.safeParse({ fullName: 'Ravi', email: 'r@x.in', password: 'passw0rd1' }).success).toBe(true);
  });
});

describe('quotationSchema', () => {
  const base = {
    customer_id: '6f1c1e9a-2f0e-4a8e-9b5e-2d7c1f0e9a11',
    quotation_date: '2026-12-18',
    expiry_date: '2027-01-17',
    tax_rate: 18,
    items: [{ item_name: 'Wardrobe', quantity: '2', unit: 'nos', rate: '15000' }],
  };

  it('coerces numeric strings', () => {
    const v = quotationSchema.parse(base);
    expect(v.items[0]).toMatchObject({ quantity: 2, rate: 15000 });
    expect(v.labour_charges).toBe(0);
  });

  it('requires at least one item and ordered dates', () => {
    expect(quotationSchema.safeParse({ ...base, items: [] }).success).toBe(false);
    expect(quotationSchema.safeParse({ ...base, expiry_date: '2026-01-01' }).success).toBe(false);
  });
});

describe('measurementItemSchema', () => {
  it('accepts optional depth as empty', () => {
    const v = measurementItemSchema.parse({
      item_name: 'Main door',
      category: 'DOOR',
      unit: 'ft',
      width: '3.5',
      height: '7',
      depth: '',
      quantity: '1',
    });
    expect(v).toMatchObject({ width: 3.5, height: 7, depth: null, quantity: 1 });
  });
});
