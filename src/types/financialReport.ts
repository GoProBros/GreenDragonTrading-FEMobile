/**
 * Financial Report types for KafiStockMobile
 * Mirrors the CapstoneProject web implementation (indicators-based).
 */

// ============================================================
// Enums
// ============================================================

/**
 * 1=Q1, 2=Q2, 3=Q3, 4=Q4, 5=YearToDate (cả năm)
 */
export enum FinancialPeriodType {
  Q1 = 1,
  Q2 = 2,
  Q3 = 3,
  Q4 = 4,
  YearToDate = 5,
}

// ============================================================
// Indicator sub-types (matching backend FinancialReportIndicatorData)
// ============================================================

export interface ProfitabilityIndicators {
  grossMargin?: number | null;
  operatingProfitMargin?: number | null;
  netMargin?: number | null;
  roe?: number | null;
  roa?: number | null;
  returnOnFixedAssets?: number | null;
}

export interface LiquidityAndSolvencyIndicators {
  currentRatio?: number | null;
  quickRatio?: number | null;
  cashRatio?: number | null;
  debtToEquity?: number | null;
  debtRatio?: number | null;
  longTermDebtRatio?: number | null;
  interestCoverageRatio?: number | null;
}

export interface EfficiencyIndicators {
  totalAssetTurnover?: number | null;
  inventoryTurnover?: number | null;
}

export interface GrowthIndicators {
  comparisonType?: string | null;
  grossProfitGrowth?: number | null;
  revenueGrowth?: number | null;
}

export interface CashFlowIndicators {
  operatingCashFlowToNetProfit?: number | null;
}

export interface FinancialReportIndicatorData {
  profitability?: ProfitabilityIndicators;
  liquidityAndSolvency?: LiquidityAndSolvencyIndicators;
  efficiency?: EfficiencyIndicators;
  growth?: GrowthIndicators;
  cashFlow?: CashFlowIndicators;
}

/** One period row from GET /api/v1/financial-reports/indicators */
export interface FinancialIndicatorItem {
  id: string;
  ticker: string;
  year: number;
  period: FinancialPeriodType;
  indicatorData?: FinancialReportIndicatorData;
}

// ============================================================
// UI helper types
// ============================================================

export type PeriodTab = 'annual' | 'quarterly';

export type IndicatorGroupKey =
  | 'profitability'
  | 'growth'
  | 'financialHealth'
  | 'efficiencyCashflow';
