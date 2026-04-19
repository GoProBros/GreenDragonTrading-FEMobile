/**
 * orderMatchingUtils — format helpers for OrderMatchingModule
 */

import { Stock } from '@/constants';

export function fmtPrice(raw: number): string {
  if (!raw) return '—';
  return (raw / 1000).toFixed(2);
}

export function fmtVol(v: number): string {
  if (!v) return '—';
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}tr`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
  return String(v);
}

export function fmtVal(v: number): string {
  if (!v) return '—';
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)} tỷ`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)} triệu`;
  return `${(v / 1_000).toFixed(0)} nghìn`;
}

export function parseSide(raw: string): 'B' | 'S' | 'N' {
  if (!raw) return 'N';
  const u = raw.toUpperCase();
  if (u.startsWith('B')) return 'B';
  if (u.startsWith('S') || u.startsWith('M')) return 'S';
  return 'N';
}

export function getPriceColor(
  price: number,
  ref: number,
  ceiling: number,
  floor: number,
): string {
  if (!price || !ref) return '#e2e8f0';
  if (ceiling > 0 && price >= ceiling) return '#d97bff';
  if (floor > 0 && price <= floor) return '#00c8f8';
  if (price > ref) return Stock.increase;
  if (price < ref) return Stock.decrease;
  return Stock.reference;
}
