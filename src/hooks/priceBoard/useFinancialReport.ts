/**
 * useFinancialReport
 * Fetches full financial reports (balance sheet / P&L / cash flow) AND indicator
 * ratios, merges them by period, and exposes 4 group tabs for the UI.
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { financialService, convertToTableRow } from '@/services/rest/financialService';
import { symbolService } from '@/services/rest';
import {
  FinancialPeriodType,
  type FinancialReportTableRow,
  type IndicatorGroupKey,
  type PeriodTab,
} from '@/types/financialReport';
import type { SimpleSymbolDto } from '@/types/symbol';

// -- types --

export type MetricFormat = 'percent' | 'ratio' | 'percent_signed' | 'billion';

export interface MetricCell {
  key: string;
  text: string;
  tone: 'default' | 'positive' | 'negative';
}

export interface MetricRow {
  key: string;
  label: string;
  cells: MetricCell[];
}

export interface IndicatorGroup {
  key: IndicatorGroupKey;
  label: string;
  accent: 'default' | 'growth' | 'risk';
}

export type ChartType = 'line' | 'bar';

export interface ChartSeriesDef {
  key: string;
  label: string;
  color: string;
  format: MetricFormat;
}

export interface ChartDataPoint {
  label: string;
  [key: string]: string | number | null;
}

interface InternalChartSeries extends ChartSeriesDef {
  getValue: (row: FinancialReportTableRow) => number | null | undefined;
}

// -- helpers --

function fmt(value: number | null | undefined, format: MetricFormat): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '\u2014';
  if (format === 'ratio') return value.toFixed(2);
  if (format === 'billion') {
    const b = value / 1_000_000_000;
    if (Math.abs(b) >= 1_000) return `${(b / 1_000).toFixed(1)} ngh\u00ecn\u00a0t\u1ef7`;
    return `${b.toFixed(1)} t\u1ef7`;
  }
  const pct = value * 100;
  if (format === 'percent_signed') {
    if (pct > 0) return `\u2191 +${pct.toFixed(1)}%`;
    if (pct < 0) return `\u2193 ${pct.toFixed(1)}%`;
    return '0.0%';
  }
  return `${pct.toFixed(1)}%`;
}

function tone(value: number | null | undefined, format: MetricFormat): MetricCell['tone'] {
  if (format === 'percent_signed') {
    if (typeof value !== 'number' || Number.isNaN(value)) return 'default';
    if (value > 0) return 'positive';
    if (value < 0) return 'negative';
  }
  return 'default';
}

function toChartValue(value: number | null | undefined, format: MetricFormat): number | null {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  if (format === 'ratio') return Number(value.toFixed(3));
  if (format === 'billion') return Number((value / 1_000_000_000).toFixed(1));
  return Number((value * 100).toFixed(2));
}

// -- group / metric definitions --

type MetricDef = {
  key: string;
  label: string;
  format: MetricFormat;
  getValue: (row: FinancialReportTableRow) => number | null | undefined;
  showComparisonType?: boolean;
};

type GroupDef = {
  key: IndicatorGroupKey;
  label: string;
  accent: 'default' | 'growth' | 'risk';
  chartType: ChartType;
  chartSeries: InternalChartSeries[];
  metrics: MetricDef[];
};

const GROUP_DEFS: GroupDef[] = [
  {
    key: 'balanceSheet',
    label: 'C\u00e2n \u0111\u1ed1i KT',
    accent: 'default',
    chartType: 'bar',
    chartSeries: [
      { key: 'totalAssets', label: 'T\u1ed5ng TS', color: '#14b8a6', format: 'billion', getValue: (r) => r.totalAssets },
      { key: 'totalEquity', label: 'V\u1ed1n CSH', color: '#22c55e', format: 'billion', getValue: (r) => r.totalEquity },
      { key: 'totalLiabilities', label: 'N\u1ee3 ph\u1ea3i tr\u1ea3', color: '#f59e0b', format: 'billion', getValue: (r) => r.totalLiabilities },
    ],
    metrics: [
      { key: 'totalAssets', label: 'T\u1ed5ng t\u00e0i s\u1ea3n', format: 'billion', getValue: (r) => r.totalAssets },
      { key: 'shortTermAssets', label: 'TS ng\u1eafn h\u1ea1n', format: 'billion', getValue: (r) => r.shortTermAssets },
      { key: 'longTermAssets', label: 'TS d\u00e0i h\u1ea1n', format: 'billion', getValue: (r) => r.longTermAssets },
      { key: 'cash', label: 'Ti\u1ec1n & T\u0110 ti\u1ec1n', format: 'billion', getValue: (r) => r.cash },
      { key: 'inventories', label: 'H\u00e0ng t\u1ed3n kho', format: 'billion', getValue: (r) => r.inventories },
      { key: 'receivablesShortTerm', label: 'Kho\u1ea3n ph\u1ea3i thu NH', format: 'billion', getValue: (r) => r.receivablesShortTerm },
      { key: 'fixedAssets', label: 'TSC\u0110', format: 'billion', getValue: (r) => r.fixedAssets },
      { key: 'totalLiabilities', label: 'N\u1ee3 ph\u1ea3i tr\u1ea3', format: 'billion', getValue: (r) => r.totalLiabilities },
      { key: 'shortTermBorrowings', label: 'Vay ng\u1eafn h\u1ea1n', format: 'billion', getValue: (r) => r.shortTermBorrowings },
      { key: 'longTermBorrowings', label: 'Vay d\u00e0i h\u1ea1n', format: 'billion', getValue: (r) => r.longTermBorrowings },
      { key: 'totalEquity', label: 'V\u1ed1n ch\u1ee7 s\u1edf h\u1eefu', format: 'billion', getValue: (r) => r.totalEquity },
      { key: 'contributedCapital', label: 'V\u1ed1n g\u00f3p', format: 'billion', getValue: (r) => r.contributedCapital },
      { key: 'retainedEarnings', label: 'L\u1ee3i nhu\u1eadn gi\u1eef l\u1ea1i', format: 'billion', getValue: (r) => r.retainedEarnings },
    ],
  },
  {
    key: 'incomeStatement',
    label: 'K\u1ebft qu\u1ea3 KD',
    accent: 'growth',
    chartType: 'bar',
    chartSeries: [
      { key: 'netRevenue', label: 'Doanh thu thu\u1ea7n', color: '#14b8a6', format: 'billion', getValue: (r) => r.netRevenue },
      { key: 'grossProfit', label: 'LN g\u1ed9p', color: '#22c55e', format: 'billion', getValue: (r) => r.grossProfit },
      { key: 'netProfit', label: 'LN r\u00f2ng', color: '#a855f7', format: 'billion', getValue: (r) => r.netProfit },
    ],
    metrics: [
      { key: 'netRevenue', label: 'Doanh thu thu\u1ea7n', format: 'billion', getValue: (r) => r.netRevenue },
      { key: 'costOfGoodsSold', label: 'Gi\u00e1 v\u1ed1n h\u00e0ng b\u00e1n', format: 'billion', getValue: (r) => r.costOfGoodsSold },
      { key: 'grossProfit', label: 'L\u1ee3i nhu\u1eadn g\u1ed9p', format: 'billion', getValue: (r) => r.grossProfit },
      { key: 'sellingExpenses', label: 'Chi ph\u00ed b\u00e1n h\u00e0ng', format: 'billion', getValue: (r) => r.sellingExpenses },
      { key: 'managementExpenses', label: 'Chi ph\u00ed QLDN', format: 'billion', getValue: (r) => r.managementExpenses },
      { key: 'financialExpenses', label: 'Chi ph\u00ed t\u00e0i ch\u00ednh', format: 'billion', getValue: (r) => r.financialExpenses },
      { key: 'interestExpenses', label: 'Chi ph\u00ed l\u00e3i vay', format: 'billion', getValue: (r) => r.interestExpenses },
      { key: 'operatingProfit', label: 'LN ho\u1ea1t \u0111\u1ed9ng', format: 'billion', getValue: (r) => r.operatingProfit },
      { key: 'profitBeforeTax', label: 'LN tr\u01b0\u1edbc thu\u1ebf', format: 'billion', getValue: (r) => r.profitBeforeTax },
      { key: 'netProfit', label: 'LN sau thu\u1ebf (r\u00f2ng)', format: 'billion', getValue: (r) => r.netProfit },
    ],
  },
  {
    key: 'cashFlow',
    label: 'D\u00f2ng ti\u1ec1n',
    accent: 'default',
    chartType: 'bar',
    chartSeries: [
      { key: 'operatingCashFlow', label: 'D\u00f2ng ti\u1ec1n H\u0110', color: '#22c55e', format: 'billion', getValue: (r) => r.operatingCashFlow },
      { key: 'investingCashFlow', label: 'D\u00f2ng ti\u1ec1n \u0110T', color: '#f59e0b', format: 'billion', getValue: (r) => r.investingCashFlow },
      { key: 'financingCashFlow', label: 'D\u00f2ng ti\u1ec1n TC', color: '#a855f7', format: 'billion', getValue: (r) => r.financingCashFlow },
    ],
    metrics: [
      { key: 'operatingCashFlow', label: 'D\u00f2ng ti\u1ec1n ho\u1ea1t \u0111\u1ed9ng', format: 'billion', getValue: (r) => r.operatingCashFlow },
      { key: 'investingCashFlow', label: 'D\u00f2ng ti\u1ec1n \u0111\u1ea7u t\u01b0', format: 'billion', getValue: (r) => r.investingCashFlow },
      { key: 'financingCashFlow', label: 'D\u00f2ng ti\u1ec1n t\u00e0i ch\u00ednh', format: 'billion', getValue: (r) => r.financingCashFlow },
      { key: 'netCashFlow', label: 'D\u00f2ng ti\u1ec1n r\u00f2ng', format: 'billion', getValue: (r) => r.netCashFlow },
    ],
  },
  {
    key: 'indicators',
    label: 'Ch\u1ec9 s\u1ed1',
    accent: 'risk',
    chartType: 'line',
    chartSeries: [
      { key: 'roe', label: 'ROE', color: '#84cc16', format: 'percent', getValue: (r) => r.profitability_roe },
      { key: 'netMargin', label: 'Bi\u00ean LN r\u00f2ng', color: '#22c55e', format: 'percent', getValue: (r) => r.profitability_netMargin },
      { key: 'grossMargin', label: 'Bi\u00ean LN g\u1ed9p', color: '#10b981', format: 'percent', getValue: (r) => r.profitability_grossMargin },
    ],
    metrics: [
      { key: 'roe', label: 'ROE', format: 'percent', getValue: (r) => r.profitability_roe },
      { key: 'roa', label: 'ROA', format: 'percent', getValue: (r) => r.profitability_roa },
      { key: 'grossMargin', label: 'Bi\u00ean LN g\u1ed9p', format: 'percent', getValue: (r) => r.profitability_grossMargin },
      { key: 'opMargin', label: 'Bi\u00ean LN ho\u1ea1t \u0111\u1ed9ng', format: 'percent', getValue: (r) => r.profitability_operatingProfitMargin },
      { key: 'netMargin', label: 'Bi\u00ean LN r\u00f2ng', format: 'percent', getValue: (r) => r.profitability_netMargin },
      { key: 'de', label: 'N\u1ee3/V\u1ed1n ch\u1ee7 (D/E)', format: 'ratio', getValue: (r) => r.liquidityAndSolvency_debtToEquity },
      { key: 'debtRatio', label: 'N\u1ee3/T\u1ed5ng TS', format: 'percent', getValue: (r) => r.liquidityAndSolvency_debtRatio },
      { key: 'currentRatio', label: 'TT hi\u1ec7n h\u00e0nh', format: 'ratio', getValue: (r) => r.liquidityAndSolvency_currentRatio },
      { key: 'quickRatio', label: 'TT nhanh', format: 'ratio', getValue: (r) => r.liquidityAndSolvency_quickRatio },
      { key: 'cashRatio', label: 'H\u1ec7 s\u1ed1 ti\u1ec1n m\u1eb7t', format: 'ratio', getValue: (r) => r.liquidityAndSolvency_cashRatio },
      { key: 'icr', label: 'Kh\u1ea3 n\u0103ng tr\u1ea3 l\u00e3i', format: 'ratio', getValue: (r) => r.liquidityAndSolvency_interestCoverageRatio },
      { key: 'tat', label: 'V\u00f2ng quay TS', format: 'ratio', getValue: (r) => r.efficiency_totalAssetTurnover },
      { key: 'it', label: 'V\u00f2ng quay t\u1ed3n kho', format: 'ratio', getValue: (r) => r.efficiency_inventoryTurnover },
      { key: 'cfProfit', label: 'D\u00f2ng ti\u1ec1n/LN r\u00f2ng', format: 'ratio', getValue: (r) => r.cashFlow_operatingCashFlowToNetProfit },
      { key: 'revenueGrowth', label: 'T\u0103ng tr\u01b0\u1edfng doanh thu', format: 'percent_signed', showComparisonType: true, getValue: (r) => r.growth_revenueGrowth },
      { key: 'gpGrowth', label: 'T\u0103ng tr\u01b0\u1edfng LN g\u1ed9p', format: 'percent_signed', showComparisonType: true, getValue: (r) => r.growth_grossProfitGrowth },
    ],
  },
];

export const INDICATOR_GROUPS: IndicatorGroup[] = GROUP_DEFS.map(({ key, label, accent }) => ({ key, label, accent }));

// -- return type --

export interface UseFinancialReportReturn {
  ticker: string;
  inputText: string;
  setInputText: (v: string) => void;
  submitTicker: () => void;
  searchResults: SimpleSymbolDto[];
  isSearching: boolean;
  selectSearchResult: (t: string) => void;
  periodTab: PeriodTab;
  setPeriodTab: (t: PeriodTab) => void;
  activeGroup: IndicatorGroupKey;
  setActiveGroup: (g: IndicatorGroupKey) => void;
  periodLabels: string[];
  canGoPrev: boolean;
  canGoNext: boolean;
  goNext: () => void;
  goPrev: () => void;
  metricRows: MetricRow[];
  chartType: ChartType;
  chartSeries: ChartSeriesDef[];
  chartData: ChartDataPoint[];
  isLoading: boolean;
  error: string | null;
  reload: () => void;
}

// -- hook --

const PAGE_SIZE = 3;
const FINANCIAL_REPORT_TICKER_KEY = 'financial_report_last_ticker';

export function useFinancialReport(initialTicker?: string): UseFinancialReportReturn {
  const normalizedInitialTicker = initialTicker?.trim().toUpperCase() ?? '';
  const [ticker, setTicker] = useState(normalizedInitialTicker || '');
  const [inputText, setInputText] = useState(normalizedInitialTicker || '');
  const [searchResults, setSearchResults] = useState<SimpleSymbolDto[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [periodTab, setPeriodTab] = useState<PeriodTab>('annual');
  const [activeGroup, setActiveGroup] = useState<IndicatorGroupKey>('balanceSheet');
  const [allData, setAllData] = useState<FinancialReportTableRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageOffset, setPageOffset] = useState(0);

  useEffect(() => {
    if (normalizedInitialTicker) {
      setTicker(normalizedInitialTicker);
      setInputText(normalizedInitialTicker);
      return;
    }
    let isMounted = true;
    const hydrateTicker = async () => {
      try {
        const storedTicker = await AsyncStorage.getItem(FINANCIAL_REPORT_TICKER_KEY);
        const resolvedTicker = storedTicker?.trim().toUpperCase() || 'VCB';
        if (!isMounted) return;
        setTicker(resolvedTicker);
        setInputText(resolvedTicker);
      } catch {
        if (!isMounted) return;
        setTicker('VCB');
        setInputText('VCB');
      }
    };
    void hydrateTicker();
    return () => { isMounted = false; };
  }, [normalizedInitialTicker]);

  useEffect(() => {
    if (!ticker) return;
    AsyncStorage.setItem(FINANCIAL_REPORT_TICKER_KEY, ticker).catch(() => {});
  }, [ticker]);

  useEffect(() => {
    const q = inputText.trim();
    if (!q || q.toUpperCase() === ticker) {
      setSearchResults([]);
      setIsSearching(false);
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      return;
    }
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    setIsSearching(true);
    searchTimerRef.current = setTimeout(async () => {
      try {
        const res = await symbolService.searchSymbols({ searchTerm: q, isTickerOnly: false, pageSize: 8 });
        setSearchResults(res.isSuccess && res.data ? res.data.items : []);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);
    return () => { if (searchTimerRef.current) clearTimeout(searchTimerRef.current); };
  }, [inputText, ticker]);

  const fetchData = useCallback(async (t: string) => {
    if (!t) return;
    setIsLoading(true);
    setError(null);
    try {
      const [reportsRes, indicatorsRes] = await Promise.all([
        financialService.getReports(t),
        financialService.getIndicators(t),
      ]);

      const reportItems = reportsRes.isSuccess && reportsRes.data ? reportsRes.data.items : [];
      const indicatorItems = indicatorsRes.isSuccess && indicatorsRes.data ? indicatorsRes.data.items : [];

      const mergedMap = new Map<string, FinancialReportTableRow>();

      reportItems.forEach((report) => {
        const row = convertToTableRow(report);
        mergedMap.set(`${row.year}-${row.period}`, row);
      });

      indicatorItems.forEach((ind) => {
        const key = `${ind.year}-${ind.period}`;
        const existing = mergedMap.get(key);
        const base: FinancialReportTableRow = existing ?? {
          id: ind.id,
          ticker: ind.ticker,
          year: ind.year,
          period: ind.period as FinancialPeriodType,
          periodLabel: ind.period === FinancialPeriodType.YearToDate ? `N\u0103m ${ind.year}` : `Q${ind.period}/${ind.year}`,
          totalAssets: 0, shortTermAssets: 0, longTermAssets: 0, totalLiabilities: 0,
          totalEquity: 0, contributedCapital: 0, retainedEarnings: 0, cash: 0,
          inventories: 0, receivablesShortTerm: 0, fixedAssets: 0,
          shortTermBorrowings: 0, longTermBorrowings: 0,
          netRevenue: 0, grossProfit: 0, operatingProfit: 0, profitBeforeTax: 0,
          netProfit: 0, costOfGoodsSold: 0, sellingExpenses: 0, managementExpenses: 0,
          financialExpenses: 0, interestExpenses: 0,
          operatingCashFlow: 0, investingCashFlow: 0, financingCashFlow: 0, netCashFlow: 0,
        };

        const iData = ind.indicatorData;
        base.profitability_roe = iData?.profitability?.roe;
        base.profitability_roa = iData?.profitability?.roa;
        base.profitability_grossMargin = iData?.profitability?.grossMargin;
        base.profitability_operatingProfitMargin = iData?.profitability?.operatingProfitMargin;
        base.profitability_netMargin = iData?.profitability?.netMargin;
        base.profitability_returnOnFixedAssets = iData?.profitability?.returnOnFixedAssets;
        base.liquidityAndSolvency_currentRatio = iData?.liquidityAndSolvency?.currentRatio;
        base.liquidityAndSolvency_quickRatio = iData?.liquidityAndSolvency?.quickRatio;
        base.liquidityAndSolvency_cashRatio = iData?.liquidityAndSolvency?.cashRatio;
        base.liquidityAndSolvency_debtToEquity = iData?.liquidityAndSolvency?.debtToEquity;
        base.liquidityAndSolvency_debtRatio = iData?.liquidityAndSolvency?.debtRatio;
        base.liquidityAndSolvency_longTermDebtRatio = iData?.liquidityAndSolvency?.longTermDebtRatio;
        base.liquidityAndSolvency_interestCoverageRatio = iData?.liquidityAndSolvency?.interestCoverageRatio;
        base.efficiency_totalAssetTurnover = iData?.efficiency?.totalAssetTurnover;
        base.efficiency_inventoryTurnover = iData?.efficiency?.inventoryTurnover;
        base.growth_revenueGrowth = iData?.growth?.revenueGrowth;
        base.growth_grossProfitGrowth = iData?.growth?.grossProfitGrowth;
        base.growth_comparisonType = iData?.growth?.comparisonType;
        base.cashFlow_operatingCashFlowToNetProfit = iData?.cashFlow?.operatingCashFlowToNetProfit;

        mergedMap.set(key, base);
      });

      if (mergedMap.size === 0) {
        setError('Kh\u00f4ng c\u00f3 d\u1eef li\u1ec7u b\u00e1o c\u00e1o t\u00e0i ch\u00ednh cho m\u00e3 n\u00e0y');
        setAllData([]);
      } else {
        setAllData(Array.from(mergedMap.values()));
        setPageOffset(0);
      }
    } catch {
      setError('L\u1ed7i k\u1ebft n\u1ed1i. Vui l\u00f2ng th\u1eed l\u1ea1i.');
      setAllData([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { void fetchData(ticker); }, [ticker, fetchData]);

  useEffect(() => { setPageOffset(0); }, [periodTab, activeGroup]);

  const filteredData = useMemo(() => {
    return allData
      .filter((row) =>
        periodTab === 'annual'
          ? row.period === FinancialPeriodType.YearToDate
          : row.period !== FinancialPeriodType.YearToDate,
      )
      .sort((a, b) => (a.year !== b.year ? a.year - b.year : a.period - b.period));
  }, [allData, periodTab]);

  const totalPeriods = filteredData.length;
  const maxOffset = Math.max(0, totalPeriods - PAGE_SIZE);
  const startIndex = maxOffset - pageOffset;
  const visibleData = filteredData.slice(
    Math.max(0, startIndex),
    Math.max(0, startIndex) + PAGE_SIZE,
  );

  const canGoPrev = pageOffset < maxOffset;
  const canGoNext = pageOffset > 0;

  const groupDef = useMemo(
    () => GROUP_DEFS.find((g) => g.key === activeGroup) ?? GROUP_DEFS[0],
    [activeGroup],
  );

  const comparisonType = useMemo(() => {
    const ct = visibleData.find((r) => r.growth_comparisonType)?.growth_comparisonType;
    return ct ?? (periodTab === 'annual' ? 'YoY' : 'QoQ');
  }, [visibleData, periodTab]);

  const metricRows = useMemo<MetricRow[]>(() => {
    return groupDef.metrics.map((metric) => {
      const label = metric.showComparisonType
        ? `${metric.label} (${comparisonType})`
        : metric.label;
      const cells = visibleData.map((row) => {
        const raw = metric.getValue(row);
        return { key: row.id, text: fmt(raw, metric.format), tone: tone(raw, metric.format) };
      });
      return { key: metric.key, label, cells };
    });
  }, [groupDef, visibleData, comparisonType]);

  const chartData = useMemo<ChartDataPoint[]>(() => {
    return visibleData.map((row) => {
      const point: ChartDataPoint = { label: row.periodLabel };
      groupDef.chartSeries.forEach((s) => {
        point[s.key] = toChartValue(s.getValue(row), s.format);
      });
      return point;
    });
  }, [groupDef, visibleData]);

  const periodLabels = useMemo(() => visibleData.map((r) => r.periodLabel), [visibleData]);

  const submitTicker = useCallback(() => {
    const t = inputText.trim().toUpperCase();
    if (!t) return;
    setTicker(t);
    setSearchResults([]);
  }, [inputText]);

  const selectSearchResult = useCallback((t: string) => {
    const upper = t.toUpperCase();
    setTicker(upper);
    setInputText(upper);
    setSearchResults([]);
  }, []);

  const reload = useCallback(() => { void fetchData(ticker); }, [ticker, fetchData]);

  return {
    ticker,
    inputText,
    setInputText,
    submitTicker,
    searchResults,
    isSearching,
    selectSearchResult,
    periodTab,
    setPeriodTab,
    activeGroup,
    setActiveGroup,
    periodLabels,
    canGoPrev,
    canGoNext,
    goPrev: () => setPageOffset((p) => Math.min(p + 1, maxOffset)),
    goNext: () => setPageOffset((p) => Math.max(p - 1, 0)),
    metricRows,
    chartType: groupDef.chartType,
    chartSeries: groupDef.chartSeries.map(({ key, label, color, format }) => ({ key, label, color, format })),
    chartData,
    isLoading,
    error,
    reload,
  };
}