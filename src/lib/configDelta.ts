const EPSILON = 1e-9;

export function parseNumber(value: string): number | null {
  if (!value) return null;
  const match = value.replace(/\s/g, "").match(/[+-]?\d+(?:[.,]\d+)?/);
  if (!match) return null;
  const n = Number(match[0].replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export interface NumericDelta {
  abs: number;
  pct: number;
}

export function numericDelta(
  theoretical: string,
  real: string,
): NumericDelta | null {
  const t = parseNumber(theoretical);
  const r = parseNumber(real);
  if (t === null || r === null) return null;
  const abs = Math.round((t - r) * 100) / 100;
  const pct =
    Math.abs(r) < EPSILON ? 0 : Math.round((abs / Math.abs(r)) * 1000) / 10;
  return { abs, pct };
}

export function zeroDelta(d: NumericDelta): boolean {
  return Math.abs(d.abs) < EPSILON && Math.abs(d.pct) < EPSILON;
}

export function deltaBadgeClass(d: NumericDelta): string {
  return zeroDelta(d) ? "badge-success" : "badge-neutral";
}

export function formatSigned(n: number): string {
  if (Math.abs(n) < EPSILON) return "0";
  const rounded = Math.round(n * 100) / 100;
  return rounded > 0 ? `+${rounded}` : `\u2212${Math.abs(rounded)}`;
}
