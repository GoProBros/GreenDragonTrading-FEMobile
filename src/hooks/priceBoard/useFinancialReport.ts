/**
 * useFinancialReport
 * Logic mirrors the web FinancialReportModule.tsx (CapstoneProject).
 *
 * - Fetches indicator data via GET /api/v1/financial-reports/indicators
 * - Supports annual / quarterly period tabs
 * - Shows 4 periods at a time, navigable with prev/next
 * - 4 indicator groups: profitability | growth | financialHealth | efficiencyCashflow
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { financialService } from '@/services/rest';
import { symbolService } from '@/services/rest';
import {
  FinancialPeriodType,
  type FinancialIndicatorItem,
  type IndicatorGroupKey,
  type PeriodTab,
} from '@/types/financialReport';
import type { SimpleSymbolDto } from '@/types/symbol';

// ── types ──────────────────────────────────────────────────────────────────

type MetricFormat = 'percent' | 'ratio' | 'percent_signed';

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
  getValue: (item: FinancialIndicatorItem) => number | null | undefined;
}

// ── helpers ────────────────────────────────────────────────────────────────

function fmt(value: number | null | undefined, format: MetricFormat): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  if (format === 'ratio') return value.toFixed(2);
  const pct = value * 100;
  if (format === 'percent_signed') {
    if (pct > 0) return `↑ +${pct.toFixed(1)}%`;
    if (pct < 0) return `↓ ${pct.toFixed(1)}%`;
    return '0.0%';
  }
  return `${pct.toFixed(1)}%`;
}

function tone(value: number | null | undefined, format: MetricFormat): MetricCell['tone'] {
  if (format !== 'percent_signed') return 'default';
  if (typeof value !== 'number' || Number.isNaN(value)) return 'default';
  if (value > 0) return 'positive';
  if (value < 0) return 'negative';
  return 'default';
}

function toChartValue(value: number | null | undefined, format: MetricFormat): number | null {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  if (format === 'ratio') return Number(value.toFixed(3));
  return Number((value * 100).toFixed(2));
}

function getPeriodLabel(item: FinancialIndicatorItem): string {
  if (item.period === FinancialPeriodType.YearToDate) return `Năm ${item.year}`;
  return `Q${item.period}/${item.year}`;
}

// ── group / metric definitions ─────────────────────────────────────────────

type MetricDef = {
  key: string;
  label: string;
  format: MetricFormat;
  getValue: (item: FinancialIndicatorItem) => number | null | undefined;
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
    key: 'profitability',
    label: 'Sinh lời',
    accent: 'default',
    chartType: 'line',
    chartSeries: [
      { key: 'roe', label: 'ROE', color: '#84cc16', format: 'percent', getValue: (r) => r.indicatorData?.profitability?.roe },
      { key: 'netMargin', label: 'Biên LN ròng', color: '#22c55e', format: 'percent', getValue: (r) => r.indicatorData?.profitability?.netMargin },
      { key: 'grossMargin', label: 'Biên LN gộp', color: '#10b981', format: 'percent', getValue: (r) => r.indicatorData?.profitability?.grossMargin },
    ],
    metrics: [
      { key: 'roe', label: 'ROE', format: 'percent', getValue: (r) => r.indicatorData?.profitability?.roe },
      { key: 'roa', label: 'ROA', format: 'percent', getValue: (r) => r.indicatorData?.profitability?.roa },
      { key: 'grossMargin', label: 'Biên LN gộp', format: 'percent', getValue: (r) => r.indicatorData?.profitability?.grossMargin },
      { key: 'opMargin', label: 'Biên LN HĐ', format: 'percent', getValue: (r) => r.indicatorData?.profitability?.operatingProfitMargin },
      { key: 'netMargin', label: 'Biên LN ròng', format: 'percent', getValue: (r) => r.indicatorData?.profitability?.netMargin },
    ],
  },
  {
    key: 'growth',
    label: 'Tăng trưởng',
    accent: 'growth',
    chartType: 'bar',
    chartSeries: [
      { key: 'revenueGrowth', label: 'Tăng trưởng DT', color: '#10b981', format: 'percent_signed', getValue: (r) => r.indicatorData?.growth?.revenueGrowth },
      { key: 'gpGrowth', label: 'Tăng trưởng LN gộp', color: '#22c55e', format: 'percent_signed', getValue: (r) => r.indicatorData?.growth?.grossProfitGrowth },
    ],
    metrics: [
      { key: 'revenueGrowth', label: 'Tăng trưởng DT', format: 'percent_signed', showComparisonType: true, getValue: (r) => r.indicatorData?.growth?.revenueGrowth },
      { key: 'gpGrowth', label: 'Tăng trưởng LN gộp', format: 'percent_signed', showComparisonType: true, getValue: (r) => r.indicatorData?.growth?.grossProfitGrowth },
    ],
  },
  {
    key: 'financialHealth',
    label: 'Sức khỏe TC',
    accent: 'risk',
    chartType: 'line',
    chartSeries: [
      { key: 'debtToEquity', label: 'Nợ/Vốn chủ (D/E)', color: '#f59e0b', format: 'ratio', getValue: (r) => r.indicatorData?.liquidityAndSolvency?.debtToEquity },
      { key: 'currentRatio', label: 'Thanh toán hiện hành', color: '#f97316', format: 'ratio', getValue: (r) => r.indicatorData?.liquidityAndSolvency?.currentRatio },
    ],
    metrics: [
      { key: 'de', label: 'Nợ/Vốn chủ (D/E)', format: 'ratio', getValue: (r) => r.indicatorData?.liquidityAndSolvency?.debtToEquity },
      { key: 'debtRatio', label: 'Nợ/Tổng TS', format: 'percent', getValue: (r) => r.indicatorData?.liquidityAndSolvency?.debtRatio },
      { key: 'currentRatio', label: 'TT hiện hành', format: 'ratio', getValue: (r) => r.indicatorData?.liquidityAndSolvency?.currentRatio },
      { key: 'quickRatio', label: 'TT nhanh', format: 'ratio', getValue: (r) => r.indicatorData?.liquidityAndSolvency?.quickRatio },
      { key: 'cashRatio', label: 'Hệ số tiền mặt', format: 'ratio', getValue: (r) => r.indicatorData?.liquidityAndSolvency?.cashRatio },
      { key: 'icr', label: 'Khả năng trả lãi', format: 'ratio', getValue: (r) => r.indicatorData?.liquidityAndSolvency?.interestCoverageRatio },
    ],
  },
  {
    key: 'efficiencyCashflow',
    label: 'HQ & Dòng tiền',
    accent: 'default',
    chartType: 'line',
    chartSeries: [
      { key: 'tat', label: 'Vòng quay TS', color: '#14b8a6', format: 'ratio', getValue: (r) => r.indicatorData?.efficiency?.totalAssetTurnover },
      { key: 'cfProfit', label: 'Dòng tiền/LN ròng', color: '#06b6d4', format: 'ratio', getValue: (r) => r.indicatorData?.cashFlow?.operatingCashFlowToNetProfit },
    ],
    metrics: [
      { key: 'tat', label: 'Vòng quay TS', format: 'ratio', getValue: (r) => r.indicatorData?.efficiency?.totalAssetTurnover },
      { key: 'it', label: 'Vòng quay tồn kho', format: 'ratio', getValue: (r) => r.indicatorData?.efficiency?.inventoryTurnover },
      { key: 'cfProfit', label: 'Dòng tiền/LN ròng', format: 'ratio', getValue: (r) => r.indicatorData?.cashFlow?.operatingCashFlowToNetProfit },
    ],
  },
];

export const INDICATOR_GROUPS: IndicatorGroup[] = GROUP_DEFS.map(({ key, label, accent }) => ({ key, label, accent }));

// ── return type ────────────────────────────────────────────────────────────

export interface UseFinancialReportReturn {
  // Ticker search
  ticker: string;
  inputText: string;
  setInputText: (v: string) => void;
  submitTicker: () => void;
  searchResults: SimpleSymbolDto[];
  isSearching: boolean;
  selectSearchResult: (t: string) => void;

  // Period tab
  periodTab: PeriodTab;
  setPeriodTab: (t: PeriodTab) => void;

  // Group
  activeGroup: IndicatorGroupKey;
  setActiveGroup: (g: IndicatorGroupKey) => void;

  // Period navigation (4 visible at a time)
  periodLabels: string[];
  canGoPrev: boolean;
  canGoNext: boolean;
  goNext: () => void;
  goPrev: () => void;

  // Table
  metricRows: MetricRow[];

  // Chart
  chartType: ChartType;
  chartSeries: ChartSeriesDef[];
  chartData: ChartDataPoint[];

  // Async state
  isLoading: boolean;
  error: string | null;
  reload: () => void;
}

// ── hook ───────────────────────────────────────────────────────────────────

const PAGE_SIZE = 4;
const FINANCIAL_REPORT_TICKER_KEY = 'financial_report_last_ticker';

export function useFinancialReport(initialTicker?: string): UseFinancialReportReturn {
  const normalizedInitialTicker = initialTicker?.trim().toUpperCase() ?? '';
  const [ticker, setTicker] = useState(normalizedInitialTicker || '');
  const [inputText, setInputText] = useState(normalizedInitialTicker || '');
  const [searchResults, setSearchResults] = useState<SimpleSymbolDto[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [periodTab, setPeriodTab] = useState<PeriodTab>('annual');
  const [activeGroup, setActiveGroup] = useState<IndicatorGroupKey>('profitability');
  const [allData, setAllData] = useState<FinancialIndicatorItem[]>([]);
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

    return () => {
      isMounted = false;
    };
  }, [normalizedInitialTicker]);

  useEffect(() => {
    if (!ticker) return;
    AsyncStorage.setItem(FINANCIAL_REPORT_TICKER_KEY, ticker).catch(() => {});
  }, [ticker]);

  // ── symbol search ────────────────────────────────────────────────────────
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
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, [inputText, ticker]);

  // ── fetch indicators ─────────────────────────────────────────────────────
  const fetchData = useCallback(async (t: string) => {
    if (!t) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await financialService.getIndicators(t);
      if (res.isSuccess && res.data) {
        setAllData(res.data.items);
        setPageOffset(0);
      } else {
        setError(res.message ?? 'Không thể tải chỉ số tài chính');
        setAllData([]);
      }
    } catch {
      setError('Lỗi kết nối. Vui lòng thử lại.');
      setAllData([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData(ticker);
  }, [ticker, fetchData]);

  // reset offset when period tab or group changes
  useEffect(() => {
    setPageOffset(0);
  }, [periodTab, activeGroup]);

  // ── filtered + sorted data ───────────────────────────────────────────────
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

  // ── metric rows ──────────────────────────────────────────────────────────
  const groupDef = useMemo(
    () => GROUP_DEFS.find((g) => g.key === activeGroup) ?? GROUP_DEFS[0],
    [activeGroup],
  );

  const comparisonType = useMemo(() => {
    const ct = visibleData.find((r) => r.indicatorData?.growth?.comparisonType)
      ?.indicatorData?.growth?.comparisonType;
    return ct ?? (periodTab === 'annual' ? 'YoY' : 'QoQ');
  }, [visibleData, periodTab]);

  const metricRows = useMemo<MetricRow[]>(() => {
    return groupDef.metrics
      .map((metric) => {
        const label = metric.showComparisonType
          ? `${metric.label} (${comparisonType})`
          : metric.label;
        const cells = visibleData.map((row) => {
          const raw = metric.getValue(row);
          return {
            key: row.id,
            text: fmt(raw, metric.format),
            tone: tone(raw, metric.format),
          };
        });
        return { key: metric.key, label, cells };
      })
      // Keep all defined metric rows (even if all dashes) so the table always shows the full grid
  }, [groupDef, visibleData, comparisonType]);

  const chartData = useMemo<ChartDataPoint[]>(() => {
    return visibleData.map((row) => {
      const point: ChartDataPoint = { label: getPeriodLabel(row) };
      groupDef.chartSeries.forEach((s) => {
        point[s.key] = toChartValue(s.getValue(row), s.format);
      });
      return point;
    });
  }, [groupDef, visibleData]);

  const periodLabels = useMemo(() => visibleData.map(getPeriodLabel), [visibleData]);

  // ── actions ──────────────────────────────────────────────────────────────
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
    goNext: () => setPageOffset((p) => Math.min(p + 1, maxOffset)),
    goPrev: () => setPageOffset((p) => Math.max(p - 1, 0)),
    metricRows,
    chartType: groupDef.chartType,
    chartSeries: groupDef.chartSeries.map(({ key, label, color, format }) => ({ key, label, color, format })),
    chartData,
    isLoading,
    error,
    reload,
  };
}
