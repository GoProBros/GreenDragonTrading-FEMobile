/**
 * Financial Report Service
 * Calls GET /api/v1/financial-reports — full balance sheet / P&L / cash flow data.
 * Also supports GET /api/v1/financial-reports/indicators for ratio-only data.
 */

import apiService from '../api';
import type { ApiResponse } from '@/types/auth';
import type { PaginatedResponse } from '@/types/auth';
import type {
  FinancialReport,
  FinancialIndicatorItem,
  FinancialReportTableRow,
  FinancialPeriodType,
} from '@/types/financialReport';

const REPORTS_URL = '/financial-reports';
const INDICATORS_URL = '/financial-reports/indicators';

// ── helpers ────────────────────────────────────────────────────────────────

function getPeriodLabel(year: number, period: number): string {
  if (period === 5) return `Năm ${year}`;
  return `Q${period}/${year}`;
}

/**
 * Flatten a raw FinancialReport into a table row the hook can consume.
 * Mirrors web convertToTableRow() from CapstoneProject/financialReportService.ts.
 */
export function convertToTableRow(report: FinancialReport): FinancialReportTableRow {
  const { reportData } = report;
  const { balanceSheet, incomeStatement, cashFlowStatement } = reportData;

  const isBank = !!balanceSheet?.bankAssets;
  const isInsurance = !!incomeStatement?.insuranceBusiness;
  const isSecurities = !!incomeStatement?.securitiesRevenue;

  // ── Balance Sheet ──────────────────────────────────────────────────────
  let shortTermAssets = 0;
  let longTermAssets = 0;
  let cash = 0;
  let receivablesShortTerm = 0;
  let inventories = 0;
  let fixedAssets = 0;

  if (isBank && balanceSheet?.bankAssets) {
    const b = balanceSheet.bankAssets;
    shortTermAssets = (b.depositsAtCentralBank || 0) + (b.depositsAtOtherCreditInstitutions || 0) + (b.tradingSecurities || 0);
    longTermAssets = (b.loansToCustomers || 0) + (b.investmentSecurities || 0) + (b.otherAssets || 0);
  } else {
    if (balanceSheet?.shortTermAssets) {
      const s = balanceSheet.shortTermAssets;
      cash = s.cash || 0;
      receivablesShortTerm = s.receivables || 0;
      inventories = s.inventories || 0;
      shortTermAssets = cash + (s.financialInvestments || 0) + receivablesShortTerm + inventories + (s.otherAssets || 0);
    }
    if (balanceSheet?.longTermAssets) {
      const l = balanceSheet.longTermAssets;
      fixedAssets = l.fixedAssets || 0;
      longTermAssets = (l.receivables || 0) + fixedAssets + (l.investmentProperty || 0) + (l.longTermAssetsInProgress || 0) + (l.financialInvestments || 0) + (l.otherAssets || 0);
    }
  }

  const totalAssets = shortTermAssets + longTermAssets;
  const shortTermLiabilities = balanceSheet?.liabilities?.shortTerm || 0;
  const longTermLiabilities = balanceSheet?.liabilities?.longTerm || 0;
  const totalLiabilities = shortTermLiabilities + longTermLiabilities;
  const contributedCapital = balanceSheet?.equity?.contributedCapital || 0;
  const retainedEarnings = balanceSheet?.equity?.retainedEarnings || 0;
  const totalEquity = contributedCapital + retainedEarnings + (balanceSheet?.equity?.treasuryShares || 0) + (balanceSheet?.equity?.otherCapital || 0);
  const shortTermBorrowings = balanceSheet?.borrowings?.shortTermBorrowings || 0;
  const longTermBorrowings = balanceSheet?.borrowings?.longTermBorrowings || 0;

  // ── Income Statement ───────────────────────────────────────────────────
  let netRevenue = 0;
  let grossProfit = 0;
  let operatingProfit = 0;
  let profitBeforeTax = 0;
  let netProfit = 0;
  let costOfGoodsSold = 0;
  let sellingExpenses = 0;
  let managementExpenses = 0;
  let financialExpenses = 0;
  let interestExpenses = 0;

  if (isBank && incomeStatement?.bankOperatingIncome) {
    const b = incomeStatement.bankOperatingIncome;
    netRevenue = b.netInterestIncome || 0;
    grossProfit = netRevenue + (b.serviceFeeIncome || 0) + (b.tradingIncome || 0) + (b.otherIncome || 0);
    operatingProfit = grossProfit;
    profitBeforeTax = incomeStatement.parentCompanyNetProfit?.profitBeforeTax || 0;
    netProfit = incomeStatement.parentCompanyNetProfit?.parentCompanyNetProfit || 0;
  } else if (isInsurance && incomeStatement?.insuranceBusiness) {
    const ins = incomeStatement.insuranceBusiness;
    netRevenue = ins.netOperatingRevenue || 0;
    grossProfit = netRevenue;
    operatingProfit = ins.operatingProfit || 0;
    profitBeforeTax = incomeStatement.parentCompanyNetProfit?.profitBeforeTax || 0;
    netProfit = incomeStatement.parentCompanyNetProfit?.parentCompanyNetProfit || 0;
  } else if (isSecurities && incomeStatement?.securitiesRevenue) {
    const sec = incomeStatement.securitiesRevenue;
    netRevenue = (sec.brokerageAndCustodyRevenue || 0) + (sec.lendingRevenue || 0) + (sec.tradingAndCapitalRevenue || 0) + (sec.investmentBankingRevenue || 0);
    grossProfit = netRevenue;
    operatingProfit = incomeStatement.profitBeforeTax?.operatingProfit || 0;
    profitBeforeTax = incomeStatement.parentCompanyNetProfit?.profitBeforeTax || 0;
    netProfit = incomeStatement.parentCompanyNetProfit?.parentCompanyNetProfit || 0;
  } else {
    netRevenue = incomeStatement?.grossProfit?.netRevenue || 0;
    costOfGoodsSold = incomeStatement?.grossProfit?.costOfGoodsSold || 0;
    grossProfit = incomeStatement?.grossProfit?.grossProfit || 0;
    sellingExpenses = incomeStatement?.expenses?.sellingExpenses || 0;
    managementExpenses = incomeStatement?.expenses?.managementExpenses || 0;
    financialExpenses = incomeStatement?.expenses?.financialExpenses || 0;
    interestExpenses = incomeStatement?.expenses?.interestExpenses || 0;
    operatingProfit = incomeStatement?.profitBeforeTax?.operatingProfit || 0;
    profitBeforeTax = incomeStatement?.profitBeforeTax?.profitBeforeTax || 0;
    netProfit = incomeStatement?.parentCompanyNetProfit?.parentCompanyNetProfit || 0;
  }

  return {
    id: report.id,
    ticker: report.ticker,
    year: report.year,
    period: report.period as FinancialPeriodType,
    periodLabel: getPeriodLabel(report.year, report.period),

    // Balance Sheet
    totalAssets,
    shortTermAssets,
    longTermAssets,
    totalLiabilities,
    totalEquity,
    contributedCapital,
    retainedEarnings,
    cash,
    inventories,
    receivablesShortTerm,
    fixedAssets,
    shortTermBorrowings,
    longTermBorrowings,

    // Income Statement
    netRevenue,
    grossProfit,
    operatingProfit,
    profitBeforeTax,
    netProfit,
    costOfGoodsSold,
    sellingExpenses,
    managementExpenses,
    financialExpenses,
    interestExpenses,

    // Cash Flow
    operatingCashFlow: cashFlowStatement?.operatingActivities || 0,
    investingCashFlow: cashFlowStatement?.investingActivities || 0,
    financingCashFlow: cashFlowStatement?.financingActivities || 0,
    netCashFlow: cashFlowStatement?.netCashFlow || 0,
  };
}

// ── Service ────────────────────────────────────────────────────────────────

class FinancialService {
  /**
   * Fetch full financial reports (balance sheet + P&L + cash flow) for a ticker.
   * Endpoint: GET /api/v1/financial-reports
   */
  async getReports(
    ticker: string,
  ): Promise<ApiResponse<PaginatedResponse<FinancialReport>>> {
    const q = new URLSearchParams({
      Ticker: ticker.toUpperCase(),
      Status: '2',
      PageIndex: '1',
      PageSize: '100',
    });
    return apiService.get<PaginatedResponse<FinancialReport>>(
      `${REPORTS_URL}?${q.toString()}`,
    );
  }

  /**
   * Fetch pre-calculated indicator ratios for a ticker.
   * Endpoint: GET /api/v1/financial-reports/indicators
   */
  async getIndicators(
    ticker: string,
  ): Promise<ApiResponse<PaginatedResponse<FinancialIndicatorItem>>> {
    const q = new URLSearchParams({
      Ticker: ticker.toUpperCase(),
      Status: '2',
      PageIndex: '1',
      PageSize: '100',
    });
    return apiService.get<PaginatedResponse<FinancialIndicatorItem>>(
      `${INDICATORS_URL}?${q.toString()}`,
    );
  }
}

export const financialService = new FinancialService();
export default financialService;
