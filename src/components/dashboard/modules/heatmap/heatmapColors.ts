/**
 * Heatmap cell color helper.
 * Maps a percent change to a tier color.
 */

import { Primary, Accent, Semantic, Stock, Gradients } from '@/constants';

export function getCellColor(pct: number): string {
  if (pct >= 6.5)  return Accent[600];
  if (pct >= 3.0)  return Primary[600];
  if (pct >= 1.0)  return Primary[500];
  if (pct > 0)     return Primary[400];
  if (pct === 0)   return Semantic.warning;
  if (pct > -1.0)  return Semantic.dangerMid;
  if (pct > -3.0)  return Semantic.danger;
  if (pct > -6.5)  return Gradients.dangerDeep[1];
  return Stock.floor;
}
