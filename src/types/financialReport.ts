/**
 * Financial Report types for KafiStockMobile
 * Mirrors the CapstoneProject web implementation (full financial reports + indicators).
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
// Balance Sheet Types
// ============================================================

export interface ShortTermAssets {
  cash: number;
  financialInvestments: number;
  receivables: number;
  inventories: number;
  otherAssets: number;
}

export interface LongTermAssets {
  receivables: number;
  fixedAssets: number;
  investmentProperty: number;
  longTermAssetsInProgress: number;
  financialInvestments: number;
  otherAssets: number;
}

export interface BankAssets {
  depositsAtCentralBank: number;
  depositsAtOtherCreditInstitutions: number;
  tradingSecurities: number;
  loansToCustomers: number;
  investmentSecurities: number;
  otherAssets: number;
}

export interface ShortTermFinancialAssets {
  cash: number;
  loans: number;
  other: number;
}

export interface TradingAndCapitalAssets {
  heldToMaturity: number;
  availableForSale: number;
  fvtpl: number;
}

export interface Liabilities {
  shortTerm: number;
  longTerm: number;
}

export interface Borrowings {
  shortTermBorrowings: number;
  longTermBorrowings: number;
}

export interface Equity {
  contributedCapital: number;
  retainedEarnings: number;
  treasuryShares: number;
  otherCapital: number;
}

export interface BalanceSheet {
  shortTermAssets?: ShortTermAssets;
  longTermAssets?: LongTermAssets;
  bankAssets?: BankAssets;
  shortTermFinancialAssets?: ShortTermFinancialAssets;
  tradingAndCapitalAssets?: TradingAndCapitalAssets;
  liabilities?: Liabilities;
  borrowings?: Borrowings;
  equity?: Equity;
}

// ============================================================
// Income Statement Types
// ============================================================

export interface BankOperatingIncome {
  netInterestIncome: number;
  serviceFeeIncome: number;
  tradingIncome: number;
  otherIncome: number;
}

export interface InsuranceBusiness {
  operatingProfit: number;
  netOperatingRevenue: number;
  operatingExpenses: number;
}

export interface SecuritiesRevenue {
  brokerageAndCustodyRevenue: number;
  lendingRevenue: number;
  tradingAndCapitalRevenue: number;
  investmentBankingRevenue: number;
}

export interface GrossProfit {
  grossProfit: number;
  netRevenue: number;
  costOfGoodsSold: number;
}

export interface Expenses {
  costOfGoodsSold: number;
  interestExpenses: number;
  sellingExpenses: number;
  financialExpenses: number;
  managementExpenses: number;
}

export interface ProfitBeforeTax {
  profitBeforeTax: number;
  operatingProfit: number;
  financialProfit: number;
  shareProfitOfAssociatesAndJoint: number;
  otherProfit: number;
  managementExpenses: number;
}

export interface ParentCompanyNetProfit {
  parentCompanyNetProfit: number;
  profitBeforeTax: number;
  corporateIncomeTax: number;
  minorityInterests: number;
}

export interface IncomeStatement {
  bankOperatingIncome?: BankOperatingIncome;
  insuranceBusiness?: InsuranceBusiness;
  securitiesRevenue?: SecuritiesRevenue;
  grossProfit?: GrossProfit;
  expenses?: Expenses;
  profitBeforeTax?: ProfitBeforeTax;
  parentCompanyNetProfit?: ParentCompanyNetProfit;
}

// ============================================================
// Cash Flow Statement Types
// ============================================================

export interface CashFlowStatement {
  netCashFlow: number;
  operatingActivities: number;
  investingActivities: number;
  financingActivities: number;
}

// ============================================================
// Main Report Types
// ============================================================

export interface ReportData {
  balanceSheet: BalanceSheet;
  incomeStatement: IncomeStatement;
  cashFlowStatement: CashFlowStatement;
}

export interface FinancialReport {
  id: string;
  ticker: string;
  year: number;
  period: FinancialPeriodType;
  reportData: ReportData;
  status: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Flattened table row (after convertToTableRow)
// ============================================================

export interface FinancialReportTableRow {
  id: string;
  ticker: string;
  year: number;
  period: FinancialPeriodType;
  periodLabel: string;

  // Balance sheet
  totalAssets: number;
  shortTermAssets: number;
  longTermAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  contributedCapital: number;
  retainedEarnings: number;
  cash: number;
  inventories: number;
  receivablesShortTerm: number;
  fixedAssets: number;
  shortTermBorrowings: number;
  longTermBorrowings: number;

  // Income statement
  netRevenue: number;
  grossProfit: number;
  operatingProfit: number;
  profitBeforeTax: number;
  netProfit: number;
  costOfGoodsSold: number;
  sellingExpenses: number;
  managementExpenses: number;
  financialExpenses: number;
  interestExpenses: number;

  // Cash flow
  operatingCashFlow: number;
  investingCashFlow: number;
  financingCashFlow: number;
  netCashFlow: number;

  // Indicators (percent/ratio)
  profitability_roe?: number | null;
  profitability_roa?: number | null;
  profitability_grossMargin?: number | null;
  profitability_operatingProfitMargin?: number | null;
  profitability_netMargin?: number | null;
  profitability_returnOnFixedAssets?: number | null;
  liquidityAndSolvency_currentRatio?: number | null;
  liquidityAndSolvency_quickRatio?: number | null;
  liquidityAndSolvency_cashRatio?: number | null;
  liquidityAndSolvency_debtToEquity?: number | null;
  liquidityAndSolvency_debtRatio?: number | null;
  liquidityAndSolvency_longTermDebtRatio?: number | null;
  liquidityAndSolvency_interestCoverageRatio?: number | null;
  liquidityAndSolvency_retainedEarningsToTotalAssets?: number | null;
  efficiency_totalAssetTurnover?: number | null;
  efficiency_inventoryTurnover?: number | null;
  growth_revenueGrowth?: number | null;
  growth_grossProfitGrowth?: number | null;
  growth_comparisonType?: string | null;
  cashFlow_operatingCashFlowToNetProfit?: number | null;
}

// ============================================================
// Indicator sub-types (for indicators-only endpoint)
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
  | 'balanceSheet'
  | 'incomeStatement'
  | 'cashFlow'
  | 'indicators';
