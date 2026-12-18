/**
 * Measurement conversions. The database stores every length in
 * millimetres; the UI converts only for display, so switching display
 * units never changes the stored value.
 *
 *   1 ft  = 12 in
 *   1 in  = 25.4 mm   (exact)
 *   1 sq ft = 0.09290304 sq m (exact)
 */
export type LengthUnit = 'ft' | 'in' | 'mm' | 'cm' | 'm';
export type AreaUnit = 'sqft' | 'sqm';

export const MM_PER_UNIT: Record<LengthUnit, number> = {
  mm: 1,
  cm: 10,
  m: 1000,
  in: 25.4,
  ft: 304.8,
};

export const SQM_PER_SQFT = 0.09290304;
export const LENGTH_UNITS: LengthUnit[] = ['ft', 'in', 'mm', 'cm', 'm'];

/** Converts a length to millimetres, rounded to the 0.001 mm the database keeps. */
export function toMillimetres(value: number, unit: LengthUnit): number {
  if (!Number.isFinite(value)) throw new RangeError('Invalid length');
  return roundTo(value * MM_PER_UNIT[unit], 3);
}

export function fromMillimetres(mm: number, unit: LengthUnit, decimals = 2): number {
  return roundTo(mm / MM_PER_UNIT[unit], decimals);
}

export function convertLength(value: number, from: LengthUnit, to: LengthUnit, decimals = 3): number {
  return roundTo((value * MM_PER_UNIT[from]) / MM_PER_UNIT[to], decimals);
}

/** Parses "5' 6\"", "5ft 6in", "5-6" (feet-inches) into millimetres. Returns null when not recognised. */
export function parseFeetInches(text: string): number | null {
  const t = text.trim().toLowerCase();
  const m = /^(\d+(?:\.\d+)?)\s*(?:'|ft|feet|-)\s*(?:(\d+(?:\.\d+)?)\s*(?:"|in|inch|inches)?)?$/.exec(t);
  if (!m) return null;
  const feet = Number(m[1]);
  const inches = m[2] ? Number(m[2]) : 0;
  if (inches >= 12) return null;
  return roundTo(feet * 304.8 + inches * 25.4, 3);
}

/** Formats millimetres as feet & inches, e.g. 1676.4 → `5' 6"`. Inches rounded to 1/8". */
export function formatFeetInches(mm: number): string {
  const totalInches = Math.round((mm / 25.4) * 8) / 8;
  let feet = Math.floor(totalInches / 12);
  let inches = totalInches - feet * 12;
  if (inches >= 12) {
    feet += 1;
    inches -= 12;
  }
  const inchText = Number.isInteger(inches) ? String(inches) : inches.toFixed(3).replace(/0+$/, '');
  return inches === 0 ? `${feet}'` : `${feet}' ${inchText}"`;
}

/** Area of `quantity` panels of width × height (mm) in square metres – same as the DB generated column. */
export function areaSqm(widthMm: number, heightMm: number, quantity = 1): number {
  return roundTo((widthMm * heightMm * quantity) / 1_000_000, 6);
}

export function sqmToSqft(sqm: number, decimals = 2): number {
  return roundTo(sqm / SQM_PER_SQFT, decimals);
}

export function sqftToSqm(sqft: number, decimals = 4): number {
  return roundTo(sqft * SQM_PER_SQFT, decimals);
}

export function area(widthMm: number, heightMm: number, quantity: number, unit: AreaUnit, decimals = 2): number {
  const sqm = (widthMm * heightMm * quantity) / 1_000_000;
  return unit === 'sqm' ? roundTo(sqm, decimals) : roundTo(sqm / SQM_PER_SQFT, decimals);
}

export function roundTo(value: number, decimals: number): number {
  const f = 10 ** decimals;
  // EPSILON nudge so 1.005 → 1.01 rather than 1.00.
  return Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * f) / f;
}
