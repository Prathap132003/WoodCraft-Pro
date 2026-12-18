import { describe, expect, it } from 'vitest';
import { formatINR, formatLength, normalisePhone, safeFileName, whatsappLink } from './index';

describe('formatting', () => {
  it('uses Indian digit grouping', () => {
    expect(formatINR(123456.5)).toBe('₹1,23,456.50');
    expect(formatINR(250000, { compact: true })).toBe('₹2.5 L');
    expect(formatINR(12500000, { compact: true })).toBe('₹1.25 Cr');
  });

  it('formats stored millimetres in the display unit', () => {
    expect(formatLength(2133.6, 'ft')).toBe(`7'`);
    expect(formatLength(2133.6, 'mm')).toBe('2134 mm');
    expect(formatLength(2133.6, 'm')).toBe('2.134 m');
  });
});

describe('contact links', () => {
  it('normalises Indian numbers', () => {
    expect(normalisePhone('98765 43210')).toBe('919876543210');
    expect(normalisePhone('+91 98765 43210')).toBe('919876543210');
    expect(normalisePhone('09876543210')).toBe('919876543210');
    expect(normalisePhone('')).toBeNull();
  });

  it('builds WhatsApp links', () => {
    expect(whatsappLink('9876543210', 'Hi')).toBe('https://wa.me/919876543210?text=Hi');
  });
});

describe('storage names', () => {
  it('sanitises file names', () => {
    expect(safeFileName('My Kitchen Photo (1).JPG')).toBe('my-kitchen-photo-1.jpg');
  });
});
