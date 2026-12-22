import { area, formatFeetInches, fromMillimetres, type LengthUnit } from '@woodcraft/business-rules';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const inrCompact = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

/** ₹1,23,456.00 (Indian digit grouping). */
export function formatINR(amount: number | null | undefined, opts: { compact?: boolean } = {}): string {
  const value = Number(amount ?? 0);
  if (opts.compact) {
    const abs = Math.abs(value);
    if (abs >= 1_00_00_000) return `₹${trim(value / 1_00_00_000)} Cr`;
    if (abs >= 1_00_000) return `₹${trim(value / 1_00_000)} L`;
    if (abs >= 1_000) return `₹${trim(value / 1_000)}K`;
    return inrCompact.format(value);
  }
  return inrFormatter.format(value);
}

function trim(n: number): string {
  return n.toFixed(2).replace(/\.?0+$/, '');
}

const localeFor = (lang: string) => (lang === 'ta' ? 'ta-IN' : 'en-IN');

/** Formats an ISO date (YYYY-MM-DD) or timestamp for display. */
export function formatDate(value: string | Date | null | undefined, lang = 'en'): string {
  if (!value) return '—';
  const d = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(localeFor(lang), { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: string | Date | null | undefined, lang = 'en'): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(localeFor(lang), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const RELATIVE_FALLBACK: Record<string, Record<string, [string, string]>> = {
  // unit: [past "N units ago", future "in N units"]
  en: {
    year: ['{n} yr ago', 'in {n} yr'],
    month: ['{n} mo ago', 'in {n} mo'],
    week: ['{n} wk ago', 'in {n} wk'],
    day: ['{n} d ago', 'in {n} d'],
    hour: ['{n} h ago', 'in {n} h'],
    minute: ['{n} min ago', 'in {n} min'],
    second: ['just now', 'just now'],
  },
  ta: {
    year: ['{n} ஆண்டு முன்', '{n} ஆண்டில்'],
    month: ['{n} மாதம் முன்', '{n} மாதத்தில்'],
    week: ['{n} வாரம் முன்', '{n} வாரத்தில்'],
    day: ['{n} நாள் முன்', '{n} நாளில்'],
    hour: ['{n} மணி முன்', '{n} மணியில்'],
    minute: ['{n} நிமி முன்', '{n} நிமியில்'],
    second: ['இப்போது', 'இப்போது'],
  },
};

/**
 * "3 hours ago" style label. Uses Intl.RelativeTimeFormat when present;
 * Hermes (React Native) does not provide it, so fall back to fixed strings.
 */
export function timeAgo(value: string | Date, lang = 'en', now = new Date()): string {
  const diffSec = Math.round((new Date(value).getTime() - now.getTime()) / 1000);
  if (!Number.isFinite(diffSec)) return '—';
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  let unit: Intl.RelativeTimeFormatUnit = 'second';
  let amount = diffSec;
  for (const [u, secs] of steps) {
    if (Math.abs(diffSec) >= secs) {
      unit = u;
      amount = Math.round(diffSec / secs);
      break;
    }
  }
  const RTF = (Intl as { RelativeTimeFormat?: typeof Intl.RelativeTimeFormat }).RelativeTimeFormat;
  if (typeof RTF === 'function') {
    try {
      return new RTF(localeFor(lang), { numeric: 'auto' }).format(amount, unit);
    } catch {
      /* fall through */
    }
  }
  const table = RELATIVE_FALLBACK[lang === 'ta' ? 'ta' : 'en']!;
  const [past, future] = table[unit] ?? table.second!;
  return (amount <= 0 ? past : future).replace('{n}', String(Math.abs(amount)));
}

/** Local ISO date (YYYY-MM-DD) without UTC shifting. */
export function todayISO(d = new Date()): string {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return todayISO(d);
}

/** Normalises an Indian phone number to E.164 digits for tel:/wa.me links. */
export function normalisePhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits.length >= 7 ? digits : null;
}

export function telLink(phone: string | null | undefined): string | null {
  const n = normalisePhone(phone);
  return n ? `tel:+${n}` : null;
}

export function whatsappLink(phone: string | null | undefined, message?: string): string | null {
  const n = normalisePhone(phone);
  if (!n) return null;
  return `https://wa.me/${n}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

/** Text-only WhatsApp share (no number) – the user picks the chat. */
export function whatsappShareLink(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function mapsLink(lat?: number | null, lng?: number | null, address?: string | null): string | null {
  if (lat != null && lng != null) return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  if (address) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  return null;
}

/** Displays a stored millimetre value in the chosen unit. */
export function formatLength(mm: number | null | undefined, unit: LengthUnit): string {
  if (mm == null) return '—';
  if (unit === 'ft') return formatFeetInches(mm);
  const decimals = unit === 'mm' ? 0 : unit === 'm' ? 3 : unit === 'cm' ? 1 : 2;
  return `${fromMillimetres(mm, unit, decimals)} ${unit}`;
}

export function formatArea(widthMm: number, heightMm: number, quantity: number, unit: 'sqft' | 'sqm'): string {
  return `${area(widthMm, heightMm, quantity, unit)} ${unit === 'sqft' ? 'sq ft' : 'm²'}`;
}

export function initials(name: string | null | undefined): string {
  return (name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

/** Safe file name segment for storage paths. */
export function safeFileName(name: string): string {
  const dot = name.lastIndexOf('.');
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
  const base = (dot > 0 ? name.slice(0, dot) : name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return `${base || 'file'}${ext ? `.${ext}` : ''}`;
}

export function randomId(): string {
  return globalThis.crypto.randomUUID();
}
