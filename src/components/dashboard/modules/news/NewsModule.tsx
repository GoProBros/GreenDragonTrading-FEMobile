/**
 * NewsModule - Module tin tá»©c chá»©ng khoÃ¡n
 * FlatList-based news feed with search, pull-to-refresh, infinite scroll
 */

import React, { useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ScrollView,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Primary, Neutral } from '@/constants';
import { useTheme } from '@/context';
import { useNewsList } from '@/hooks/dashboard';
import { NewsItemCard } from './NewsItemCard';
import type { NewsArticleDto } from '@/types/news';

interface NewsModuleProps {
  onNewsPress?: (article: NewsArticleDto) => void;
  /** When true, renders a ScrollView instead of FlatList to avoid VirtualizedList nesting warning */
  embedded?: boolean;
}

export const NewsModule: React.FC<NewsModuleProps> = ({ onNewsPress, embedded = false }) => {
  const { colors } = useTheme();
  const {
    articles,
    loading,
    refreshing,
    loadingMore,
    searchText,
    setSearchText,
    debouncedSearch,
    handleRefresh,
    handleLoadMore,
    handleClearSearch,
    formatRelativeTime,
  } = useNewsList();

  const renderItem = useCallback(({ item, index }: { item: NewsArticleDto; index: number }) => (
    <NewsItemCard
      item={item}
      featured={index === 0}
      colors={colors}
      formatRelativeTime={formatRelativeTime}
      onPress={() => onNewsPress?.(item)}
    />
  ), [colors, formatRelativeTime, onNewsPress]);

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
          <Path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z"
            stroke={Neutral.gray600} strokeWidth="1.5" />
          <Path d="M7 7h4M7 11h10M7 15h6"
            stroke={Neutral.gray600} strokeWidth="1.5" strokeLinecap="round" />
        </Svg>
        <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
          KhÃ´ng tÃ¬m tháº¥y tin tá»©c
        </Text>
        {debouncedSearch ? (
          <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
            Thá»­ tÃ¬m kiáº¿m mÃ£ cá»• phiáº¿u khÃ¡c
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
      ) : embedded ? (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={Primary[600]}
              colors={[Primary[600]]}
            />
          }
          onScroll={({ nativeEvent }) => {
            const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
            const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 80;
            if (isCloseToBottom) handleLoadMore();
          }}
          scrollEventThrottle={400}
        >
          {articles.length === 0 ? renderEmpty() : (
            <>
              {articles.map((article, index) => (
                <View key={String(article.id)}>
                  {index > 0 && <View style={styles.separator} />}
                  <NewsItemCard
                    item={article}
                    featured={index === 0}
                    colors={colors}
                    formatRelativeTime={formatRelativeTime}
                    onPress={() => onNewsPress?.(article)}
                  />
                </View>
              ))}
              {loadingMore && (
                <View style={styles.footerLoader}>
                  <ActivityIndicator size="small" color={Primary[600]} />
                </View>
              )}
            </>
          )}
        </ScrollView>
      ) : (
        <FlatList
          data={articles}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          nestedScrollEnabled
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
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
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
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingTop: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubtitle: {
    fontSize: 14,
  },
});
