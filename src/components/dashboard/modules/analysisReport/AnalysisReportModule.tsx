/**
 * AnalysisReportModule — Mobile port of the web AnalysisReportModule.
 *
 * List view:  search + source filter → paginated table
 * Detail view: metadata, tickers, file info
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { EXPO_PUBLIC_API_URL } from '@env';
import { Primary, Stock, Gradients } from '@/constants';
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
import { analysisReportService } from '@/services/rest';
import type { AnalysisReport, AnalysisReportCategory, AnalysisReportSource } from '@/types/analysisReport';

const PAGE_SIZE = 10;
const API_ORIGIN = EXPO_PUBLIC_API_URL ?? 'https://chung-khoan-api.techleaf.pro';
const SCREEN_HEIGHT = Dimensions.get('window').height;

// ── helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('vi-VN');
}

// ── Spinner ───────────────────────────────────────────────────────────────────

const Spinner: React.FC<{ size?: number; color?: string }> = ({ size = 20, color = Primary[500] }) => (
  <ActivityIndicator size="small" color={color} style={{ width: size, height: size }} />
);

// ── SearchBar ─────────────────────────────────────────────────────────────────

interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  colors: ReturnType<typeof useTheme>['colors'];
}

const SearchBar: React.FC<SearchBarProps> = ({ value, onChange, placeholder, colors }) => (
  <View style={[styles.searchRow, { borderBottomColor: colors.borderFaint }]}>
    <View style={[styles.searchWrap, { backgroundColor: colors.bgSubtle, borderColor: colors.borderFaint }]}>
      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" style={styles.searchIcon}>
        <Path
          d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"
          stroke={colors.textMuted}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </Svg>
      <TextInput
        style={[styles.searchInput, { color: colors.textPrimary }]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder ?? 'Tìm báo cáo...'}
        placeholderTextColor={colors.textMuted}
      />
    </View>
  </View>
);

// ── Source picker ─────────────────────────────────────────────────────────────

interface SourcePickerProps {
  sources: AnalysisReportSource[];
  active: string;
  onSelect: (code: string) => void;
  colors: ReturnType<typeof useTheme>['colors'];
}

const SourcePicker: React.FC<SourcePickerProps> = ({ sources, active, onSelect, colors }) => (
  <View style={styles.sourceRow}>
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      data={[{ code: '', name: 'Tất cả' }, ...sources]}
      keyExtractor={(item) => item.code}
      contentContainerStyle={styles.sourceList}
      renderItem={({ item }) => {
        const isActive = item.code === active;
        return (
          <TouchableOpacity
            style={styles.sourcePillTouchable}
            onPress={() => onSelect(item.code)}
            activeOpacity={0.75}
          >
            {isActive ? (
              <LinearGradient
                colors={Gradients.primaryTeal}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.sourcePillActive}
              >
                <Text style={[styles.sourcePillText, { color: '#fff' }]}>{item.name}</Text>
              </LinearGradient>
            ) : (
              <View style={[styles.sourcePillInactive, { backgroundColor: colors.bgSubtle, borderColor: colors.borderFaint }]}>
                <Text style={[styles.sourcePillText, { color: colors.textMuted }]}>{item.name}</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      }}
    />
  </View>
);

// ── ReportRow ─────────────────────────────────────────────────────────────────

interface ReportRowProps {
  item: AnalysisReport;
  onPress: (r: AnalysisReport) => void;
  colors: ReturnType<typeof useTheme>['colors'];
}

const ReportRow: React.FC<ReportRowProps> = ({ item, onPress, colors }) => (
  <TouchableOpacity
    style={[styles.reportRow, { borderBottomColor: colors.borderFaint }]}
    onPress={() => onPress(item)}
    activeOpacity={0.7}
  >
    <Text style={[styles.reportTicker, { color: Primary[400] }]} numberOfLines={1}>
      {item.tickers && item.tickers.length > 0 ? item.tickers.join(', ') : '—'}
    </Text>
    <View style={styles.reportMeta}>
      <Text style={[styles.reportDate, { color: colors.textMuted }]}>{formatDate(item.publishDate)}</Text>
    </View>
    <Text style={[styles.reportTitle, { color: colors.textPrimary }]} numberOfLines={2}>
      {item.title}
    </Text>
  </TouchableOpacity>
);

// ── DetailView ────────────────────────────────────────────────────────────────

interface DetailViewProps {
  report: AnalysisReport;
  sourceName: string;
  categoryName: string;
  onBack: () => void;
  bottomPadding: number;
  colors: ReturnType<typeof useTheme>['colors'];
}

const DetailView: React.FC<DetailViewProps> = ({ report, sourceName, categoryName, onBack, bottomPadding, colors }) => {
  const [webLoading, setWebLoading] = useState(true);
  const hasFile = (report.fileSize ?? 0) > 0;
  const pdfViewerUrl =
    'https://docs.google.com/viewer?url=' +
    encodeURIComponent(`${API_ORIGIN}/api/v1/files/download?category=2&entityId=${report.id}`) +
    '&embedded=true';

  return (
    <View style={styles.detailContainer}>
      {/* Back header */}
      <View style={[styles.detailHeader, { borderBottomColor: colors.borderFaint }]}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            <Path
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
              stroke={colors.textMuted}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </TouchableOpacity>
        <Text style={[styles.detailHeaderTitle, { color: colors.textPrimary }]} numberOfLines={2}>
          {report.title}
        </Text>
      </View>

      {/* Metadata section (compact scroll) */}
      <ScrollView
        style={undefined}
        contentContainerStyle={[
          styles.detailBody,
          { paddingBottom: bottomPadding + 8 },
        ]}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        {/* Meta grid */}
        <View style={styles.metaGrid}>
          <MetaItem label="Nguồn" value={sourceName || report.sourceId} colors={colors} />
          <MetaItem label="Phân loại" value={categoryName || report.categoryId} colors={colors} />
          <MetaItem label="Ngày xuất bản" value={formatDate(report.publishDate)} colors={colors} />
          <MetaItem label="Ngày cập nhật" value={formatDate(report.updatedAt)} colors={colors} />
        </View>

        {/* Description */}
        {!!report.description && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Mô tả</Text>
            <Text style={[styles.sectionText, { color: colors.textSecondary }]}>{report.description}</Text>
          </View>
        )}

        {/* Tickers */}
        {report.tickers && report.tickers.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Mã chứng khoán</Text>
            <View style={styles.tickerRow}>
              {report.tickers.map((t) => (
                <View key={t} style={[styles.tickerChip, { backgroundColor: 'rgba(22,163,74,0.15)' }]}>
                  <Text style={[styles.tickerText, { color: Primary[400] }]}>{t}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* File name label when has file */}
        {hasFile && (
          <View style={styles.fileNameRow}>
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
              <Path
                d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                stroke={Primary[400]}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </Svg>
            <Text style={[styles.fileNameLabel, { color: colors.textMuted }]} numberOfLines={1}>
              {report.originalFileName ?? 'Tài liệu'}
              {(report.fileSize ?? 0) > 0 ? `  ·  ${((report.fileSize ?? 0) / 1024).toFixed(1)} KB` : ''}
            </Text>
          </View>
        )}

        {/* Inline PDF viewer — fixed height so entire page scrolls together */}
        {hasFile && (
          <View style={[styles.inlineViewer, { borderTopColor: colors.borderFaint }]}>
            <WebView
              source={{ uri: pdfViewerUrl }}
              onLoadStart={() => setWebLoading(true)}
              onLoadEnd={() => setWebLoading(false)}
              style={styles.webView}
              scrollEnabled={false}
              nestedScrollEnabled
            />
            {webLoading && (
              <View style={styles.viewerLoading}>
                <ActivityIndicator size="large" color={Primary[500]} />
                <Text style={[styles.viewerLoadingText, { color: colors.textMuted }]}>Đang tải tài liệu...</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const MetaItem: React.FC<{ label: string; value: string; colors: ReturnType<typeof useTheme>['colors'] }> = ({
  label,
  value,
  colors,
}) => (
  <View style={styles.metaItem}>
    <Text style={[styles.metaLabel, { color: colors.textMuted }]}>{label}</Text>
    <Text style={[styles.metaValue, { color: colors.textSecondary }]} numberOfLines={2}>
      {value}
    </Text>
  </View>
);

// ── Main ──────────────────────────────────────────────────────────────────────

export const AnalysisReportModule: React.FC = () => {
  const { colors } = useTheme();
  const tabBarHeight = useSafeBottomTabBarHeight();

  const [reports, setReports] = useState<AnalysisReport[]>([]);
  const [allSources, setAllSources] = useState<AnalysisReportSource[]>([]);
  const [allCategories, setAllCategories] = useState<AnalysisReportCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pageIndex, setPageIndex] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');

  // Detail
  const [selectedReport, setSelectedReport] = useState<AnalysisReport | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── fetch ───────────────────────────────────────────────────────────────────

  const fetchPage = useCallback(
    async (page: number, append: boolean, term: string, source: string) => {
      if (append) setLoadingMore(true);
      else { setLoading(true); setError(null); }
      try {
        const res = await analysisReportService.getReports({
          pageIndex: page,
          pageSize: PAGE_SIZE,
          searchTerm: term || undefined,
          sourceId: source || undefined,
        });
        if (res.isSuccess && res.data) {
          const items = res.data.items ?? [];
          setReports((prev) => (append ? [...prev, ...items] : items));
          setHasMore(res.data.hasNextPage ?? false);
          setPageIndex(page);
        } else {
          setError(res.message || 'Không thể tải danh sách báo cáo');
        }
      } catch {
        setError('Lỗi kết nối. Vui lòng thử lại.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  useEffect(() => {
    void fetchPage(1, false, searchTerm, sourceFilter);
  }, [fetchPage, searchTerm, sourceFilter]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setSearchTerm(searchInput), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [searchInput]);

  useEffect(() => {
    void analysisReportService.getSources().then((res) => {
      if (res.isSuccess && res.data) setAllSources(res.data.items ?? []);
    });
    void analysisReportService.getCategories().then((res) => {
      if (res.isSuccess && res.data) setAllCategories(res.data.items ?? []);
    });
  }, []);

  // ── detail helpers ─────────────────────────────────────────────────────────

  const sourceName = (id: string) => {
    const s = allSources.find((x) => x.code === id);
    return s ? `${s.code} — ${s.name}` : id;
  };

  const categoryName = (id: string) => {
    const c = allCategories.find((x) => x.code === id);
    return c ? c.name : id;
  };

  // ── detail view ────────────────────────────────────────────────────────────

  if (selectedReport) {
    return (
      <DetailView
        report={selectedReport}
        sourceName={sourceName(selectedReport.sourceId)}
        categoryName={categoryName(selectedReport.categoryId)}
        onBack={() => setSelectedReport(null)}
        bottomPadding={tabBarHeight}
        colors={colors}
      />
    );
  }

  // ── list view ──────────────────────────────────────────────────────────────

  return (
    <View style={styles.container}>
      <SearchBar value={searchInput} onChange={setSearchInput} colors={colors} />
      <SourcePicker sources={allSources} active={sourceFilter} onSelect={setSourceFilter} colors={colors} />

      {loading ? (
        <View style={styles.centered}>
          <Spinner size={28} color={Primary[500]} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: colors.textMuted }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryBtn, { overflow: 'hidden' }]}
            onPress={() => void fetchPage(1, false, searchTerm, sourceFilter)}
          >
            <LinearGradient
              colors={Gradients.primaryTeal}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ paddingHorizontal: 20, paddingVertical: 8 }}
            >
              <Text style={[styles.retryText, { color: '#fff' }]}>Thử lại</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ReportRow item={item} onPress={setSelectedReport} colors={colors} />
          )}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          contentContainerStyle={reports.length === 0 ? styles.emptyContainer : { paddingBottom: tabBarHeight }}
          onEndReached={() => {
            if (hasMore && !loadingMore) {
              void fetchPage(pageIndex + 1, true, searchTerm, sourceFilter);
            }
          }}
          onEndReachedThreshold={0.3}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                {searchTerm || sourceFilter ? 'Không tìm thấy báo cáo phù hợp' : 'Không có báo cáo nào'}
              </Text>
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={[styles.loadMore, { borderTopColor: colors.borderFaint }]}>
                <Spinner size={16} color={colors.textMuted} />
              </View>
            ) : reports.length > 0 && !hasMore ? (
              <Text style={[styles.footerText, { color: colors.textMuted }]}>
                Đã hiển thị tất cả {reports.length} báo cáo
              </Text>
            ) : null
          }
        />
      )}
    </View>
  );
};

// ── styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyContainer: { flexGrow: 1 },

  // Search
  searchRow: { paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, height: 36,
  },
  searchIcon: { marginRight: 6 },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 0 },

  // Source filter
  sourceRow: { height: 44 },
  sourceList: { paddingHorizontal: 12, alignItems: 'center', gap: 8, height: 44 },
  sourcePillTouchable: {
    borderRadius: 20,
    alignSelf: 'center',
  },
  sourcePillActive: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  sourcePillInactive: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  sourcePillText: { fontSize: 12, fontWeight: '600' },

  // Report row
  reportRow: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  reportMeta: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  reportTicker: { fontSize: 12, fontWeight: '700', fontFamily: 'monospace', marginBottom: 2 },
  reportDate: { fontSize: 11 },
  reportTitle: { fontSize: 13, lineHeight: 18 },

  // Error / retry
  errorText: { fontSize: 13, textAlign: 'center', marginBottom: 12 },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: 8 },
  retryText: { fontSize: 13, fontWeight: '600' },

  // Footer
  loadMore: { paddingVertical: 12, alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth },
  loadMoreText: { fontSize: 13 },
  footerText: { fontSize: 12, textAlign: 'center', paddingVertical: 10 },
  emptyText: { fontSize: 13, textAlign: 'center' },

  // Detail
  detailContainer: { flex: 1 },
  detailHeader: {
    flexDirection: 'row', alignItems: 'flex-start',
    paddingHorizontal: 12, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, gap: 8,
  },
  backBtn: { padding: 4, marginTop: 2 },
  detailHeaderTitle: { flex: 1, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  detailBody: { padding: 16, gap: 16 },

  // Meta grid
  metaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metaItem: { width: '46%' },
  metaLabel: { fontSize: 10, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 },
  metaValue: { fontSize: 13 },

  // Section
  section: { gap: 6 },
  sectionLabel: { fontSize: 10, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  sectionText: { fontSize: 13, lineHeight: 20 },

  // Tickers
  tickerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tickerChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  tickerText: { fontSize: 12, fontWeight: '700', fontFamily: 'monospace' },

  // File card
  fileCard: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 10, borderWidth: 1, padding: 10, gap: 10,
  },
  fileIcon: { flexShrink: 0 },
  fileInfo: { flex: 1 },
  fileName: { fontSize: 13, fontWeight: '600' },
  fileSize: { fontSize: 11, marginTop: 1 },
  pdfNote: { fontSize: 11, fontStyle: 'italic' },

  // File name row (compact)
  fileNameRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingTop: 4, paddingBottom: 2,
  },
  fileNameLabel: { flex: 1, fontSize: 12 },

  // Inline viewer (fixed height, scrolls with parent ScrollView)
  metaScroll: { maxHeight: 220 },
  inlineViewer: { height: SCREEN_HEIGHT * 0.65, borderTopWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  webView: { flex: 1, backgroundColor: '#fff' },
  viewerLoading: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center', alignItems: 'center', backgroundColor: '#0d0d0d',
  },
  viewerLoadingText: { marginTop: 8, fontSize: 13 },
});
