/**
 * NewsItemCard — memoized article card for NewsModule
 * Supports featured (index=0) and compact (index>0) layouts.
 */

import React, { memo } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Neutral, Gradients } from '@/constants';
import type { AppColors } from '@/constants';
import type { NewsArticleDto } from '@/types/news';

interface NewsItemCardProps {
  item: NewsArticleDto;
  featured?: boolean;
  colors: AppColors;
  formatRelativeTime: (iso: string) => string;
  onPress?: () => void;
}

export const NewsItemCard: React.FC<NewsItemCardProps> = memo(({
  item,
  featured = false,
  colors,
  formatRelativeTime,
  onPress,
}) => {
  if (featured) {
    return (
      <TouchableOpacity
        style={[styles.featuredCard, { backgroundColor: colors.bgCard }]}
        activeOpacity={0.7}
        onPress={onPress}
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
              <Path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z"
                stroke={Neutral.gray500} strokeWidth="1.5" />
              <Path d="M8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 21"
                stroke={Neutral.gray500} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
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
                {item.tickers.slice(0, 4).map(ticker => (
                  <LinearGradient
                    key={ticker}
                    colors={Gradients.primaryTeal}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.tickerBadge]}
                  >
                    <Text style={[styles.tickerText, { color: '#fff' }]}>{ticker}</Text>
                  </LinearGradient>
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
    );
  }

  return (
    <TouchableOpacity
      style={[styles.compactCard, { backgroundColor: colors.bgCard }]}
      activeOpacity={0.7}
      onPress={onPress}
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
              {item.tickers.slice(0, 3).map(ticker => (
                <LinearGradient
                  key={ticker}
                  colors={Gradients.primaryTeal}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.tickerBadge]}
                >
                  <Text style={[styles.tickerText, { color: '#fff' }]}>{ticker}</Text>
                </LinearGradient>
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
  );
});

const styles = StyleSheet.create({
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
});
