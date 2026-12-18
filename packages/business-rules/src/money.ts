/**
 * Exact decimal helpers for INR amounts. Values are carried as integer
 * paise (BigInt) so client previews match PostgreSQL `numeric` rounding
 * (round half away from zero) to the paisa.
 */

/** Parses a decimal number/string into an integer scaled by 10^scale, rounding half away from zero. */
export function toScaled(value: number | string, scale: number): bigint {
  const text = typeof value === 'number' ? numberToPlainString(value) : value.trim();
  if (!/^-?\d*(\.\d*)?$/.test(text) || text === '' || text === '-' || text === '.') {
    throw new RangeError(`Invalid decimal: ${String(value)}`);
  }
  const negative = text.startsWith('-');
  const [intPart = '0', fracPart = ''] = (negative ? text.slice(1) : text).split('.');
  const padded = (fracPart + '0'.repeat(scale + 1)).slice(0, scale + 1);
  let scaled = BigInt((intPart || '0') + padded.slice(0, scale));
  if (Number(padded[scale]) >= 5) scaled += 1n;
  return negative ? -scaled : scaled;
}

function numberToPlainString(n: number): string {
  if (!Number.isFinite(n)) throw new RangeError(`Invalid number: ${n}`);
  // toFixed avoids exponent notation; 10 places is beyond any precision we store.
  return n.toFixed(10).replace(/\.?0+$/, '') || '0';
}

/** Divides with rounding half away from zero. */
export function divRound(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < 0n !== denominator < 0n;
  const n = numerator < 0n ? -numerator : numerator;
  const d = denominator < 0n ? -denominator : denominator;
  const q = (n * 2n + d) / (2n * d);
  return negative ? -q : q;
}

export const toPaise = (rupees: number | string): bigint => toScaled(rupees, 2);

export function paiseToRupees(paise: bigint): number {
  return Number(paise) / 100;
}
