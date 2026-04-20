export function toCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  if (!Number.isFinite(cents)) return 0;
  return cents / 100;
}

export function formatCurrency(amount: number): string {
  return fromCents(toCents(amount)).toFixed(2);
}

export function sumAsCents(values: number[]): number {
  return values.reduce((sum, value) => sum + toCents(value), 0);
}
