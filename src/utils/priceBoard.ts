/**
 * PriceBoard helper utilities.
 * Shared between PriceBoardScreen and its row components.
 */

import { Animated } from 'react-native';
import { Neutral, Stock } from '@/constants';
import type { MarketSymbolDto } from '@/types/marketData';

/** Returns the appropriate text color for a stock based on its current price tier. */
export function calcPriceColor(data: MarketSymbolDto | undefined): string {
  if (!data) return Neutral.gray400;
  const p = data.lastPrice;
  if (!p) return Neutral.gray400;
  if (data.ceilingPrice && p >= data.ceilingPrice) return Stock.ceiling;
  if (data.floorPrice && p <= data.floorPrice) return Stock.floor;
  if (data.referencePrice) {
    if (p > data.referencePrice) return Stock.increase;
    if (p < data.referencePrice) return Stock.decrease;
    return Stock.reference;
  }
  return Stock.reference;
}

/** Normalize raw index codes (with hyphens / spaces) to internal canonical form. */
export function normalizeIndexCode(rawCode: string | undefined): string {
  const code = (rawCode || '').toUpperCase().replace(/\s+/g, '');
  if (!code) return '';

  if (code === 'VN-INDEX') return 'VNINDEX';
  if (code === 'HNX-INDEX') return 'HNXINDEX';
  if (code === 'UPCOM' || code === 'UPCOMINDEX') return 'HNXUPCOMINDEX';

  return code;
}

/** Format totalMatchVal (VND) → e.g. "28.92K Tỷ" or "856.3 Tỷ" */
export function formatIndexVal(val: number): string {
  const ty = val / 1e9; // convert to tỷ
  if (ty >= 1000) {
    return `${(ty / 1000).toFixed(2)}K Tỷ`;
  }
  return `${ty.toFixed(1)} Tỷ`;
}

/** Cheap shallow equality for two string arrays (order-sensitive). */
export function areStringArraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/** Format a numeric volume as full number with comma separators: 1,234,567. */
export function formatVolume(totalVol: number): string {
  if (totalVol > 0) return totalVol.toLocaleString('en-US');
  return '--';
}

/**
 * Trigger a directional price flash on a cell.
 * anim goes to +1 (up = green) or -1 (down = red), then fades to 0.
 * Uses useNativeDriver: false so backgroundColor interpolation works on Android.
 */
export function triggerPriceFlash(anim: Animated.Value, isUp: boolean): void {
  anim.setValue(isUp ? 1 : -1);
  Animated.timing(anim, { toValue: 0, duration: 500, useNativeDriver: false }).start();
}

/**
 * Trigger a volume flash on a cell (amber).
 * anim goes to 1, then fades to 0.
 */
export function triggerVolFlash(anim: Animated.Value): void {
  anim.setValue(1);
  Animated.timing(anim, { toValue: 0, duration: 500, useNativeDriver: false }).start();
}

/** Format a price change in VND (raw value, not /1000). Adds + sign for positives. */
export function formatPriceChange(change: number | undefined): string {
  if (change === undefined) return '--';
  if (change === 0) return '-';
  const formatted = (change / 1000).toFixed(2);
  return change > 0 ? `+${formatted}` : formatted;
}

/** Format a raw price (VND) to display value (divided by 1000, 2 decimals). */
export function formatPrice(lastPrice: number | undefined): string {
  if (!lastPrice) return '--';
  return (lastPrice / 1000).toFixed(2);
}
