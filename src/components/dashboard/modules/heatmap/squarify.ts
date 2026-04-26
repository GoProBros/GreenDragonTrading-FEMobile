/**
 * Squarified Treemap Layout Algorithm
 * Used by HeatmapModule to render a 2-level treemap (sector -> stock).
 */

import type { HeatmapItem } from '@/services/rest';

export const SECTOR_HEADER_H = 18;
export const CELL_GAP = 1;

export interface TreeNode {
  id: string;
  value: number;
  scaledArea: number;
  stocks?: HeatmapItem[];
}

export interface PlacedNode extends TreeNode {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SectorGroup {
  name: string;
  value: number;
  stocks: HeatmapItem[];
}

export interface LayoutResult {
  sectorRects: PlacedNode[];
  stockRects: PlacedNode[];
}

export function squarifyLayout(
  nodes: TreeNode[],
  x: number, y: number, w: number, h: number,
  result: PlacedNode[],
): void {
  if (nodes.length === 0 || w <= 0 || h <= 0) return;

  if (nodes.length === 1) {
    result.push({ ...nodes[0], x, y, w, h });
    return;
  }

  const isWide = w >= h;
  const shortSide = isWide ? h : w;

  // Find the optimal row that minimises worst aspect ratio
  const row: TreeNode[] = [];
  let rowArea = 0;
  let prevWorst = Infinity;

  for (let i = 0; i < nodes.length; i++) {
    const testArea = rowArea + nodes[i].scaledArea;
    const rowLen = testArea / shortSide;
    if (rowLen <= 0) continue;

    let worst = 0;
    for (const rn of row) {
      const cellDim = rn.scaledArea / rowLen;
      if (cellDim > 0) worst = Math.max(worst, Math.max(rowLen / cellDim, cellDim / rowLen));
    }
    const newCellDim = nodes[i].scaledArea / rowLen;
    if (newCellDim > 0) worst = Math.max(worst, Math.max(rowLen / newCellDim, newCellDim / rowLen));

    // Stop if adding this node worsens aspect ratio (and we already have something in the row)
    if (row.length > 0 && worst > prevWorst) break;

    row.push(nodes[i]);
    rowArea += nodes[i].scaledArea;
    prevWorst = worst;
  }

  if (row.length === 0) {
    // Fallback: add first node
    row.push(nodes[0]);
    rowArea = nodes[0].scaledArea;
  }

  const rowLen = rowArea / shortSide;
  let pos = isWide ? y : x;

  for (const rn of row) {
    const cellDim = rn.scaledArea / rowLen;
    result.push({
      ...rn,
      x: isWide ? x      : pos,
      y: isWide ? pos    : y,
      w: isWide ? rowLen : cellDim,
      h: isWide ? cellDim : rowLen,
    });
    pos += cellDim;
  }

  // Recurse on remaining nodes in the leftover rectangle
  const remaining = nodes.slice(row.length);
  if (remaining.length > 0) {
    squarifyLayout(
      remaining,
      isWide ? x + rowLen : x,
      isWide ? y          : y + rowLen,
      isWide ? w - rowLen : w,
      isWide ? h          : h - rowLen,
      result,
    );
  }
}

export function computeHeatmapLayout(
  sectors: SectorGroup[],
  totalW: number,
  totalH: number,
): LayoutResult {
  const grandTotal = sectors.reduce((s, sec) => s + sec.value, 0);
  if (grandTotal === 0 || totalW <= 0 || totalH <= 0) return { sectorRects: [], stockRects: [] };

  const totalArea = totalW * totalH;

  // Level-1: sector nodes
  const sectorNodes: TreeNode[] = sectors
    .filter(s => s.value > 0)
    .sort((a, b) => b.value - a.value)
    .map(s => ({
      id: s.name,
      value: s.value,
      scaledArea: (s.value / grandTotal) * totalArea,
      stocks: s.stocks,
    }));

  const sectorRects: PlacedNode[] = [];
  squarifyLayout(sectorNodes, 0, 0, totalW, totalH, sectorRects);

  // Level-2: stocks inside each sector rect
  const stockRects: PlacedNode[] = [];

  for (const secRect of sectorRects) {
    const sector = sectorNodes.find(s => s.id === secRect.id);
    if (!sector || !sector.stocks?.length) continue;

    const innerX = secRect.x + CELL_GAP;
    const innerY = secRect.y + SECTOR_HEADER_H;
    const innerW = secRect.w - CELL_GAP * 2;
    const innerH = secRect.h - SECTOR_HEADER_H - CELL_GAP;
    if (innerW <= 2 || innerH <= 2) continue;

    const innerArea = innerW * innerH;
    const stocks: HeatmapItem[] = sector.stocks;
    const sectorStockTotal = stocks.reduce((s, stk) => {
      const val = stk.totalValue > 0 ? stk.totalValue : stk.volume * stk.currentPrice;
      return s + Math.max(val, 1);
    }, 0);
    if (sectorStockTotal === 0) continue;

    const stockNodes: TreeNode[] = stocks
      .map(stk => {
        const val = Math.max(stk.totalValue > 0 ? stk.totalValue : stk.volume * stk.currentPrice, 1);
        return {
          id: stk.ticker,
          value: val,
          scaledArea: (val / sectorStockTotal) * innerArea,
        };
      })
      .sort((a, b) => b.value - a.value);

    squarifyLayout(stockNodes, innerX, innerY, innerW, innerH, stockRects);
  }

  return { sectorRects, stockRects };
}
