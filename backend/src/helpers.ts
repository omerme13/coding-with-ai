import type { Response } from 'express';

/** Parse a query-string value into an int, falling back when it isn't a number. */
export function toInt(value: unknown, fallback: number): number {
  const n = parseInt(String(value), 10);
  return Number.isNaN(n) ? fallback : n;
}

/** snake_case DB row -> camelCase object for the API. */
export function toCamel(row: object): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    out[key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())] = value;
  }
  return out;
}

export function notFound(res: Response, what: string) {
  res.status(404).json({ error: `${what} not found` });
}

/** Format a Date the way SQLite's datetime('now') does: "YYYY-MM-DD HH:MM:SS" (UTC). */
export function toSqlDate(d: Date = new Date()): string {
  return d.toISOString().replace('T', ' ').slice(0, 19);
}
