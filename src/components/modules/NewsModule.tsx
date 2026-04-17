/**
 * NewsModule - Module tin tức chứng khoán
 * FlatList-based news feed with search, pull-to-refresh, infinite scroll
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  FlatList,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Primary, Neutral } from '@/constants';
import { useTheme } from '@/context/ThemeContext';
import { useDebounce } from '@/hooks/useDebounce';
import newsService from '@/services/newsService';
import type { NewsArticleDto } from '@/types/news';

interface NewsModuleProps {
  onNewsPress?: (article: NewsArticleDto) => void;
}

export function NewsModule({ onNewsPress }: NewsModuleProps): JSX.Element {
  const { colors } = useTheme();
  const [articles, setArticles] = useState<NewsArticleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pageIndex, setPageIndex] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText, 400);
  const isFirstLoad = useRef(true);

  const fetchNews = useCallback(async (page: number, reset: boolean) => {
    if (reset) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }
    const search = debouncedSearch.trim() || undefined;
    const res = await newsService.getNews({ pageIndex: page, pageSize: 15, search });
    if (res.isSuccess && res.data) {
      const items = res.data.items;
      setArticles(prev => reset ? items : [...prev, ...items]);
      setHasMore(res.data.hasNextPage);
    }
    setLoading(false);
    setLoadingMore(false);
    setRefreshing(false);
  }, [debouncedSearch]);

  useEffect(() => {
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      fetchNews(1, true);
      return;
    }
    setPageIndex(1);
    fetchNews(1, true);
  }, [debouncedSearch]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setPageIndex(1);
    fetchNews(1, true);
  }, [fetchNews]);

  const handleLoadMore = useCallback(() => {
    if (!hasMore || loadingMore || loading) return;
    const next = pageIndex + 1;
    setPageIndex(next);
    fetchNews(next, false);
  }, [hasMore, loadingMore, loading, pageIndex, fetchNews]);

  const handleClearSearch = useCallback(() => {
    setSearchText('');
  }, []);

  const formatRelativeTime = useCallback((iso: string): string => {
    const now = Date.now();
    const published = new Date(iso).getTime();
    const diffMs = now - published;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Vừa xong';
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} giờ trước`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 7) return `${diffDay} ngày trước`;
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }, []);

  const renderFeaturedItem = useCallback(({ item }: { item: NewsArticleDto }) => (
    <TouchableOpacity
      style={[styles.featuredCard, { backgroundColor: colors.bgCard }]}
      activeOpacity={0.7}
      onPress={() => onNewsPress?.(item)}
    >
      {item.thumbnailUrl ? (
        <Image
          source={{ uri: item.thumbnailUrl }}
          style={styles.featuredImage}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.featuredImage, styles.placeholderImage, { backgroundColor: colors.bgElevated }]}>
          <Svg width={32} height={32} viewBox="0 0 24 24" fill="none">
            <Path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z" stroke={Neutral.gray500} strokeWidth="1.5" />
            <Path d="M8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 21" stroke={Neutral.gray500} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </View>
      )}
      <View style={styles.featuredContent}>
        <Text style={[styles.featuredTitle, { color: colors.textPrimary }]} numberOfLines={2}>
          {item.title}
        </Text>
        {item.summary ? (
          <Text style={[styles.featuredSummary, { color: colors.textSecondary }]} numberOfLines={2}>
            {item.summary}
          </Text>
        ) : null}
        <View style={styles.featuredMeta}>
          <View style={styles.metaRow}>
            {item.source ? (
              <Text style={[styles.sourceText, { color: colors.textMuted }]}>{item.source}</Text>
            ) : null}
            <Text style={[styles.timeText, { color: colors.textMuted }]}>
              {formatRelativeTime(item.publishedAt)}
            </Text>
          </View>
          {item.tickers.length > 0 ? (
            <View style={styles.tickerRow}>
              {item.tickers.slice(0, 4).map((ticker) => (
                <View key={ticker} style={[styles.tickerBadge, { backgroundColor: `${Primary[600]}18` }]}>
                  <Text style={[styles.tickerText, { color: Primary[500] }]}>{ticker}</Text>
                </View>
              ))}
              {item.tickers.length > 4 ? (
                <Text style={[styles.moreTickersText, { color: colors.textMuted }]}>
                  +{item.tickers.length - 4}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  ), [colors, formatRelativeTime, onNewsPress]);

  const renderCompactItem = useCallback(({ item }: { item: NewsArticleDto }) => (
    <TouchableOpacity
      style={[styles.compactCard, { backgroundColor: colors.bgCard }]}
      activeOpacity={0.7}
      onPress={() => onNewsPress?.(item)}
    >
      <View style={styles.compactBody}>
        <View style={styles.compactTextArea}>
          <Text style={[styles.compactTitle, { color: colors.textPrimary }]} numberOfLines={2}>
            {item.title}
          </Text>
          <View style={styles.compactMeta}>
            {item.source ? (
              <Text style={[styles.sourceText, { color: colors.textMuted }]} numberOfLines={1}>
                {item.source}
              </Text>
            ) : null}
            <View style={styles.dot} />
            <Text style={[styles.timeText, { color: colors.textMuted }]}>
              {formatRelativeTime(item.publishedAt)}
            </Text>
          </View>
          {item.tickers.length > 0 ? (
            <View style={styles.tickerRow}>
              {item.tickers.slice(0, 3).map((ticker) => (
                <View key={ticker} style={[styles.tickerBadge, { backgroundColor: `${Primary[600]}18` }]}>
                  <Text style={[styles.tickerText, { color: Primary[500] }]}>{ticker}</Text>
                </View>
              ))}
              {item.tickers.length > 3 ? (
                <Text style={[styles.moreTickersText, { color: colors.textMuted }]}>
                  +{item.tickers.length - 3}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
        {item.thumbnailUrl ? (
          <Image
            source={{ uri: item.thumbnailUrl }}
            style={styles.compactImage}
            resizeMode="cover"
          />
        ) : null}
      </View>
    </TouchableOpacity>
  ), [colors, formatRelativeTime, onNewsPress]);

  const renderItem = useCallback(({ item, index }: { item: NewsArticleDto; index: number }) => {
    if (index === 0) return renderFeaturedItem({ item });
    return renderCompactItem({ item });
  }, [renderFeaturedItem, renderCompactItem]);

  const renderFooter = useCallback(() => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={Primary[600]} />
      </View>
    );
  }, [loadingMore]);

  const renderEmpty = useCallback(() => {
    if (loading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Svg width={48} height={48} viewBox="0 0 24 24" fill="none">
          <Path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z" stroke={Neutral.gray600} strokeWidth="1.5" />
          <Path d="M7 7h4M7 11h10M7 15h6" stroke={Neutral.gray600} strokeWidth="1.5" strokeLinecap="round" />
        </Svg>
        <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
          Không tìm thấy tin tức
        </Text>
        {debouncedSearch ? (
          <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
            Thử tìm kiếm mã cổ phiếu khác
          </Text>
        ) : null}
      </View>
    );
  }, [loading, colors, debouncedSearch]);

  const keyExtractor = useCallback((item: NewsArticleDto) => String(item.id), []);

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: colors.bgCard, borderColor: colors.borderFaint }]}>
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
          <Path
            d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
            stroke={Neutral.gray400}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Tìm theo mã CK (VD: VCB, FPT...)"
          placeholderTextColor={Neutral.gray500}
          style={[styles.searchInput, { color: colors.textPrimary }]}
          autoCapitalize="characters"
          returnKeyType="search"
        />
        {searchText.length > 0 ? (
          <TouchableOpacity onPress={handleClearSearch} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path d="M18 6L6 18M6 6l12 12" stroke={Neutral.gray400} strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* News List */}
      {loading && articles.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Primary[600]} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>Đang tải tin tức...</Text>
        </View>
      ) : (
        <FlatList
          data={articles}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={Primary[600]}
              colors={[Primary[600]]}
            />
          }
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  separator: {
    height: 10,
  },
  featuredCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  featuredImage: {
    width: '100%',
    height: 180,
  },
  placeholderImage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredContent: {
    padding: 12,
  },
  featuredTitle: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  featuredSummary: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 6,
  },
  featuredMeta: {
    marginTop: 10,
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compactCard: {
    borderRadius: 12,
    padding: 12,
  },
  compactBody: {
    flexDirection: 'row',
    gap: 12,
  },
  compactTextArea: {
    flex: 1,
    gap: 6,
  },
  compactTitle: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  compactMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compactImage: {
    width: 88,
    height: 88,
    borderRadius: 8,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Neutral.gray500,
  },
  sourceText: {
    fontSize: 11,
  },
  timeText: {
    fontSize: 11,
  },
  tickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  tickerBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 100,
  },
  tickerText: {
    fontSize: 11,
    fontWeight: '600',
  },
  moreTickersText: {
    fontSize: 11,
    marginLeft: 2,
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  emptySubtitle: {
    fontSize: 13,
  },
});
