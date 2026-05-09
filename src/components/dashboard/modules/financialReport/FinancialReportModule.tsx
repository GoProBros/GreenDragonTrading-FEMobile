/**
 * FinancialReportModule — Full financial report design
 * Shows balance sheet, income statement, cash flow, and indicator ratios.
 *
 * Layout (top → bottom):
 *  1. Ticker search bar (absolute dropdown) — optional via hideSearch
 *  2. Group tabs (Cân đối KT | Kết quả KD | Dòng tiền | Chỉ số)
 *  3. Chart (SVG bar/line, height 160)
 *  4. Period navigator (Hàng Năm / Hàng Quý + 4 period labels + prev/next)
 *  5. Metrics table (label column + 4 value columns)
 */

import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  LayoutChangeEvent,
} from 'react-native';
import Svg, { Path, Line, Rect, Circle, Text as SvgText, G } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Primary, Neutral, Stock, Gradients } from '@/constants';
import { useTheme } from '@/context';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';

/** Safe wrapper — returns 0 when rendered outside a Bottom Tab Navigator. */
function useSafeBottomTabBarHeight(): number {
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useBottomTabBarHeight();
  } catch {
    return 0;
  }
}
import {
  useFinancialReport,
  INDICATOR_GROUPS,
  type MetricRow,
  type MetricCell,
  type ChartSeriesDef,
  type ChartDataPoint,
  type ChartType,
} from '@/hooks/priceBoard';
import type { IndicatorGroupKey, PeriodTab } from '@/types/financialReport';
import type { SimpleSymbolDto } from '@/types/symbol';

// ── accent colours by group ───────────────────────────────────────────────────

const GROUP_ACCENT: Record<IndicatorGroupKey, string> = {
  balanceSheet: Primary[600],
  incomeStatement: Primary[600],
  cashFlow: Primary[600],
  indicators: Primary[600],
};

// ── cell tone colours ─────────────────────────────────────────────────────────

function toneColor(tone: MetricCell['tone']): string | undefined {
  if (tone === 'positive') return Stock.increase;
  if (tone === 'negative') return Stock.decrease;
  return undefined;
}
// ── IndicatorChart (SVG) ──────────────────────────────────────────────────

interface IndicatorChartProps {
  chartType: ChartType;
  data: ChartDataPoint[];
  series: ChartSeriesDef[];
}

const CHART_HEIGHT = 160;
const PAD = { top: 12, right: 24, bottom: 24, left: 36 };

const IndicatorChart: React.FC<IndicatorChartProps> = ({ chartType, data, series }) => {
  const [width, setWidth] = useState(0);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
  }, []);

  if (data.length === 0) return null;

  const cW = Math.max(0, width - PAD.left - PAD.right);
  const cH = CHART_HEIGHT - PAD.top - PAD.bottom;

  // Collect all numeric values for Y range
  const allValues: number[] = [];
  data.forEach((pt) => {
    series.forEach((s) => {
      const v = pt[s.key];
      if (typeof v === 'number') allValues.push(v);
    });
  });

  if (allValues.length === 0) return null;

  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const pad = rawMax === rawMin ? Math.abs(rawMax) * 0.1 + 0.01 : (rawMax - rawMin) * 0.15;
  const yMin = rawMin - pad;
  const yMax = rawMax + pad;
  const yRange = yMax - yMin;

  const toX = (i: number) => {
    if (data.length === 1) return PAD.left + cW / 2;
    return PAD.left + (i / (data.length - 1)) * cW;
  };
  const toY = (v: number) => PAD.top + cH - ((v - yMin) / yRange) * cH;
  const zeroY = Math.min(PAD.top + cH, Math.max(PAD.top, toY(0)));

  // Y axis ticks (4)
  const yTicks = [0, 1, 2, 3].map((i) => {
    const v = yMin + (yRange * i) / 3;
    const display = Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2);
    return { y: toY(v), label: display };
  });

  const GRID_COLOR = '#2a2a2a';
  const AXIS_COLOR = '#444';
  const LABEL_COLOR = '#888';
  const FONT_SIZE = 8;

  return (
    <View style={styles.chartWrap} onLayout={onLayout}>
      {width > 0 && (
        <Svg width={width} height={CHART_HEIGHT}>
          {/* Grid lines */}
          {yTicks.map((tick, i) => (
            <Line key={i} x1={PAD.left} y1={tick.y} x2={PAD.left + cW} y2={tick.y}
              stroke={GRID_COLOR} strokeWidth={1} />
          ))}
          {/* Zero baseline for bar chart */}
          {chartType === 'bar' && (
            <Line x1={PAD.left} y1={zeroY} x2={PAD.left + cW} y2={zeroY}
              stroke={AXIS_COLOR} strokeWidth={1} strokeDasharray="3,2" />
          )}

          {/* Y-axis labels */}
          {yTicks.map((tick, i) => (
            <SvgText key={i} x={PAD.left - 4} y={tick.y + 3}
              fontSize={FONT_SIZE} fill={LABEL_COLOR} textAnchor="end">
              {tick.label}
            </SvgText>
          ))}

          {/* X-axis labels */}
          {data.map((pt, i) => (
            <SvgText key={i} x={toX(i)} y={CHART_HEIGHT - 4}
              fontSize={FONT_SIZE} fill={LABEL_COLOR} textAnchor="middle">
              {pt.label}
            </SvgText>
          ))}

          {chartType === 'line' ? (
            series.map((s) => {
              const points = data
                .map((pt, i) => {
                  const v = pt[s.key];
                  return typeof v === 'number' ? { x: toX(i), y: toY(v) } : null;
                })
                .filter((p): p is { x: number; y: number } => p !== null);
              if (points.length < 1) return null;
              const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
              return (
                <G key={s.key}>
                  <Path d={d} stroke={s.color} strokeWidth={2} fill="none" />
                  {points.map((p, i) => (
                    <Circle key={i} cx={p.x} cy={p.y} r={3} fill={s.color} />
                  ))}
                </G>
              );
            })
          ) : (
            // Bar chart
            (() => {
              const groupW = cW / data.length;
              const barW = Math.max(4, (groupW / series.length) * 0.75);
              return data.map((pt, gi) => (
                <G key={gi}>
                  {series.map((s, si) => {
                    const v = pt[s.key];
                    if (typeof v !== 'number') return null;
                    const barX = PAD.left + gi * groupW + si * (groupW / series.length) + (groupW - series.length * barW) / 2;
                    const barTop = Math.min(zeroY, toY(v));
                    const barH = Math.abs(toY(v) - zeroY);
                    return (
                      <Rect key={s.key} x={barX} y={barTop}
                        width={barW} height={Math.max(1, barH)}
                        fill={s.color} rx={1} />
                    );
                  })}
                </G>
              ));
            })()
          )}
        </Svg>
      )}

      {/* Legend */}
      <View style={styles.chartLegend}>
        {series.map((s) => (
          <View key={s.key} style={styles.chartLegendItem}>
            <View style={[styles.chartLegendDot, { backgroundColor: s.color }]} />
            <Text style={styles.chartLegendLabel}>{s.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};
// ── TickerSearchBar ───────────────────────────────────────────────────────────

interface TickerSearchBarProps {
  ticker: string;
  inputText: string;
  setInputText: (v: string) => void;
  onSubmit: () => void;
  searchResults: SimpleSymbolDto[];
  isSearching: boolean;
  onSelect: (t: string) => void;
  textColor: string;
  mutedColor: string;
  cardBg: string;
  borderColor: string;
}

const TickerSearchBar: React.FC<TickerSearchBarProps> = ({
  ticker,
  inputText,
  setInputText,
  onSubmit,
  searchResults,
  isSearching,
  onSelect,
  textColor,
  mutedColor,
  cardBg,
  borderColor,
}) => {
  const showDropdown = searchResults.length > 0 || isSearching;

  return (
    <View style={styles.tickerSearchContainer}>
      <View style={[styles.searchBarWrap, { backgroundColor: cardBg }]}>
        <View style={[styles.searchBar, { backgroundColor: '#111', borderColor }]}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" style={styles.searchIcon}>
            <Path
              d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
              stroke={Neutral.gray500}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </Svg>
          <TextInput
            style={[styles.searchInput, { color: textColor }]}
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={onSubmit}
            placeholder="Nhập mã cổ phiếu..."
            placeholderTextColor={Neutral.gray600}
            autoCapitalize="characters"
            returnKeyType="search"
          />
          {inputText.length > 0 && (
            <TouchableOpacity
              onPress={() => setInputText('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                <Path d="M18 6L6 18M6 6l12 12" stroke={Neutral.gray500} strokeWidth="2" strokeLinecap="round" />
              </Svg>
            </TouchableOpacity>
          )}
        </View>

        <LinearGradient
          colors={Gradients.primaryTeal}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.tickerChip}
        >
          <Text style={styles.tickerChipText}>{ticker}</Text>
        </LinearGradient>
      </View>

      {showDropdown && (
        <View style={[styles.searchDropdown, { backgroundColor: cardBg, borderColor }]}>
          {isSearching ? (
            <ActivityIndicator size="small" color={Primary[500]} style={styles.dropdownLoader} />
          ) : (
            searchResults.map((item) => (
              <TouchableOpacity
                key={item.ticker}
                style={[styles.searchItem, { borderBottomColor: borderColor }]}
                onPress={() => onSelect(item.ticker)}
                activeOpacity={0.7}
              >
                <Text style={[styles.searchItemTicker, { color: Primary[400] }]}>{item.ticker}</Text>
                <Text style={[styles.searchItemName, { color: mutedColor }]} numberOfLines={1}>
                  {item.viCompanyName ?? item.enCompanyName ?? ''}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      )}
    </View>
  );
};

// ── GroupTabs ─────────────────────────────────────────────────────────────────

interface GroupTabsProps {
  active: IndicatorGroupKey;
  onSelect: (k: IndicatorGroupKey) => void;
  mutedColor: string;
}

const GroupTabs: React.FC<GroupTabsProps> = ({ active, onSelect, mutedColor }) => (
  <View style={styles.groupTabRow}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.groupTabContent}
    >
      {INDICATOR_GROUPS.map((g) => {
        const isActive = g.key === active;
        const accent = GROUP_ACCENT[g.key];
        return (
          <TouchableOpacity
            key={g.key}
            style={styles.groupTabTouchable}
            onPress={() => onSelect(g.key)}
            activeOpacity={0.75}
          >
            {isActive ? (
              <LinearGradient
                colors={Gradients.primaryTeal}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.groupTabActive}
              >
                <Text style={[styles.groupTabText, { color: '#fff' }]}>{g.label}</Text>
              </LinearGradient>
            ) : (
              <View style={styles.groupTabInactive}>
                <Text style={[styles.groupTabText, { color: mutedColor }]}>{g.label}</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  </View>
);

// ── PeriodNavigator ───────────────────────────────────────────────────────────

interface PeriodNavigatorProps {
  activePeriodTab: PeriodTab;
  onChangePeriodTab: (t: PeriodTab) => void;
  periodLabels: string[];
  canGoPrev: boolean;
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  mutedColor: string;
  textColor: string;
}

const PeriodNavigator: React.FC<PeriodNavigatorProps> = ({
  activePeriodTab,
  onChangePeriodTab,
  periodLabels,
  canGoPrev,
  canGoNext,
  onPrev,
  onNext,
  mutedColor,
  textColor,
}) => (
  <View>
    {/* Row 1: Period type pills — same pattern as MarketFilterPills */}
    <View style={styles.periodTypeRow}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.periodTypeContent}
      >
        {(['annual', 'quarterly'] as PeriodTab[]).map((t) => {
          const active = activePeriodTab === t;
          return (
            <TouchableOpacity
              key={t}
              style={styles.periodTypePillTouchable}
              onPress={() => onChangePeriodTab(t)}
              activeOpacity={0.75}
            >
              {active ? (
                <LinearGradient
                  colors={Gradients.primaryTeal}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.periodTypePillActive}
                >
                  <Text style={[styles.periodTypePillText, { color: '#fff' }]}>
                    {t === 'annual' ? 'Hàng Năm' : 'Hàng Quý'}
                  </Text>
                </LinearGradient>
              ) : (
                <View style={styles.periodTypePillInactive}>
                  <Text style={[styles.periodTypePillText, { color: mutedColor }]}>
                    {t === 'annual' ? 'Hàng Năm' : 'Hàng Quý'}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>

    {/* Row 2: Year navigation arrows + period labels */}
    <View style={styles.periodNavRow}>
      {/* Spacer matching metricTableLabel width */}
      <View style={styles.periodNavSpacer} />

      {/* Left arrow, flush against year labels */}
      <TouchableOpacity
        style={{ opacity: canGoPrev ? 1 : 0.3 }}
        onPress={onPrev}
        disabled={!canGoPrev}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path d="M15 19l-7-7 7-7" stroke={textColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </TouchableOpacity>

      <View style={styles.periodLabelsCols}>
        {periodLabels.map((label) => (
          <Text key={label} style={[styles.periodLabel, { color: textColor }]}>{label}</Text>
        ))}
        {Array.from({ length: Math.max(0, 3 - periodLabels.length) }).map((_, i) => (
          <Text key={`ep-${i}`} style={styles.periodLabel}> </Text>
        ))}
      </View>

      {/* Right arrow, flush against year labels */}
      <TouchableOpacity
        style={{ opacity: canGoNext ? 1 : 0.3 }}
        onPress={onNext}
        disabled={!canGoNext}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path d="M9 5l7 7-7 7" stroke={textColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </TouchableOpacity>
    </View>
  </View>
);

// ── Main component ────────────────────────────────────────────────────────────

interface FinancialReportModuleProps {
  ticker?: string;
  hideSearch?: boolean;
}

export const FinancialReportModule: React.FC<FinancialReportModuleProps> = ({ ticker: initialTicker, hideSearch = false }) => {
  const { colors } = useTheme();
  const tabBarHeight = useSafeBottomTabBarHeight();

  const {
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
    goNext,
    goPrev,
    metricRows,
    chartType,
    chartSeries,
    chartData,
    isLoading,
    error,
    reload,
  } = useFinancialReport(initialTicker);

  const handleSelectGroup = useCallback(
    (k: IndicatorGroupKey) => setActiveGroup(k),
    [setActiveGroup],
  );

  return (
    <View style={hideSearch ? undefined : styles.container}>

      {/* 1. Ticker search bar */}
      {!hideSearch && (
        <TickerSearchBar
          ticker={ticker}
          inputText={inputText}
          setInputText={setInputText}
          onSubmit={submitTicker}
          searchResults={searchResults}
          isSearching={isSearching}
          onSelect={selectSearchResult}
          textColor={colors.textPrimary}
          mutedColor={colors.textMuted}
          cardBg={colors.bgCard}
          borderColor={colors.borderFaint}
        />
      )}

      {/* 2. Group tabs */}
      <GroupTabs
        active={activeGroup}
        onSelect={handleSelectGroup}
        mutedColor={colors.textMuted}
      />

      {/* Body */}
      {isLoading && metricRows.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Primary[500]} />
          <Text style={[styles.stateText, { color: colors.textMuted }]}>Đang tải dữ liệu...</Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Svg width={40} height={40} viewBox="0 0 24 24" fill="none">
            <Path
              d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
              stroke={Neutral.gray600}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </Svg>
          <Text style={[styles.stateText, { color: colors.textMuted }]}>{error}</Text>
          <TouchableOpacity style={[styles.retryBtn, { overflow: 'hidden' }]} onPress={reload}>
            <LinearGradient
              colors={Gradients.primaryTeal}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ paddingHorizontal: 24, paddingVertical: 8 }}
            >
              <Text style={[styles.retryText, { color: '#fff' }]}>Thử lại</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      ) : (() => {
          const bodyContent = (
            <>
              {/* Chart */}
              <IndicatorChart chartType={chartType} data={chartData} series={chartSeries} />

              {/* 3. Period navigator */}
              <PeriodNavigator
                activePeriodTab={periodTab}
                onChangePeriodTab={setPeriodTab}
                periodLabels={periodLabels}
                canGoPrev={canGoPrev}
                canGoNext={canGoNext}
                onPrev={goPrev}
                onNext={goNext}
                mutedColor={colors.textMuted}
                textColor={colors.textPrimary}
              />

              <View style={[styles.divider, { backgroundColor: colors.borderFaint }]} />

              {isLoading && (
                <ActivityIndicator size="small" color={Primary[500]} style={styles.inlineLoader} />
              )}

              {/* 4. Metrics rows */}
              {metricRows.length === 0 && !isLoading ? (
                <View style={styles.centered}>
                  <Text style={[styles.stateText, { color: colors.textMuted }]}>
                    Không có dữ liệu báo cáo tài chính
                  </Text>
                </View>
              ) : (
                <>
                  {metricRows.map((row, idx) => (
                    <View
                      key={row.key}
                      style={[
                        styles.metricTableRow,
                        idx % 2 === 0 && styles.metricTableRowEven,
                        { borderBottomColor: colors.borderFaint },
                      ]}
                    >
                      <Text style={[styles.metricTableLabel, { color: colors.textMuted }]} numberOfLines={2}>
                        {row.label}
                      </Text>
                      {row.cells.map((cell) => {
                        const cellColor = toneColor(cell.tone) ?? (cell.text === '—' ? '#555' : colors.textPrimary);
                        return (
                          <Text key={cell.key} style={[styles.metricTableCell, { color: cellColor }]}>
                            {cell.text}
                          </Text>
                        );
                      })}
                      {Array.from({ length: Math.max(0, 3 - row.cells.length) }).map((_, i) => (
                        <Text key={`ec-${i}`} style={[styles.metricTableCell, { color: '#555' }]}>—</Text>
                      ))}
                    </View>
                  ))}
                </>
              )}
            </>
          );

          return hideSearch ? (
            <View>{bodyContent}</View>
          ) : (
            <ScrollView
              style={styles.bodyContainer}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: tabBarHeight }}
            >
              {bodyContent}
            </ScrollView>
          );
        })()}
    </View>
  );
};

// ── styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },
  bodyContainer: { flex: 1 },

  // Search bar
  tickerSearchContainer: {
    zIndex: 100,
    elevation: 10,
  },
  searchBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    height: 38,
    marginRight: 8,
  },
  searchIcon: { marginRight: 6 },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 0 },
  tickerChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  tickerChipText: { fontSize: 13, fontWeight: '700', letterSpacing: 0.5, color: '#fff' },

  // Search dropdown (absolute)
  searchDropdown: {
    position: 'absolute',
    top: 54,
    left: 12,
    right: 12,
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
    zIndex: 200,
    elevation: 10,
    maxHeight: 280,
  },
  dropdownLoader: { paddingVertical: 12 },
  searchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchItemTicker: { fontSize: 13, fontWeight: '700', width: 52, marginRight: 10 },
  searchItemName: { flex: 1, fontSize: 12 },

  // Group tabs
  groupTabRow: { height: 52 },
  groupTabContent: {
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
    height: 52,
  },
  groupTab: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    alignSelf: 'center',
  },
  groupTabTouchable: {
    borderRadius: 20,
    alignSelf: 'center',
  },
  groupTabActive: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
  },
  groupTabInactive: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: '#333',
  },
  groupTabText: { fontSize: 13, fontWeight: '600' },

  // Period navigator
  periodTypeRow: { height: 44 },
  periodTypeContent: {
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 8,
    height: 44,
  },
  periodTypePill: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    alignSelf: 'center',
  },
  periodTypePillTouchable: {
    borderRadius: 20,
    alignSelf: 'center',
  },
  periodTypePillActive: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  periodTypePillInactive: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 20,
  },
  periodTypePillText: { fontSize: 13, fontWeight: '600' },
  periodNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  periodNavSpacer: { width: 100, marginRight: 4 },
  periodLabelsCols: { flex: 1, flexDirection: 'row' },
  periodLabel: { flex: 1, fontSize: 11, fontWeight: '700', textAlign: 'center' },

  // Divider / inline loader
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: 12 },
  inlineLoader: { position: 'absolute', top: 8, right: 16, zIndex: 10 },

  // Metrics table
  metricsScroll: { flex: 1 },
  metricTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  metricTableRowEven: { backgroundColor: 'rgba(255,255,255,0.03)' },
  metricTableLabel: { width: 100, fontSize: 12, lineHeight: 16, marginRight: 4 },
  metricTableCell: { flex: 1, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  noMetricsText: { textAlign: 'center', paddingVertical: 24, fontSize: 13 },

  // Chart
  chartWrap: {
    marginHorizontal: 8,
    marginBottom: 4,
  },
  chartLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    paddingVertical: 4,
    gap: 8,
  },
  chartLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  chartLegendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  chartLegendLabel: {
    fontSize: 10,
    color: '#888',
  },

  // State views
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 60,
  },
  stateText: { fontSize: 13, marginTop: 12, textAlign: 'center' },
  retryBtn: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 8, borderRadius: 8 },
  retryText: { fontSize: 13, fontWeight: '600' },
});

