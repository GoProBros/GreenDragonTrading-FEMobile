/**
 * NewsDetailScreen - Màn hình chi tiết tin tức
 * Fetch dữ liệu từ API backend theo newsId
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Image,
  Share,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { RouteProp } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { Brand, Neutral, Stock, darkColors, Primary, Gradients } from '@/constants';
import { newsService } from '@/services/rest';
import type { NewsArticleDto } from '@/types/news';
import type { RootStackParamList } from '@/types';

type RouteParams = RouteProp<RootStackParamList, 'NewsDetail'>;

export const NewsDetailScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteParams>();
  const { newsId } = route.params;

  const [article, setArticle] = useState<NewsArticleDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const res = await newsService.getNewsById(newsId);
      if (res.isSuccess && res.data) {
        setArticle(res.data);
      }
      setLoading(false);
    };
    load();
  }, [newsId]);

  const formatTime = (iso: string): string => {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const handleShare = useCallback(async () => {
    if (!article) return;
    try {
      await Share.share({
        message: `${article.title}\n\n${article.link ?? ''}`,
        title: article.title,
      });
    } catch {
      // ignore share errors
    }
  }, [article]);

  const handleSave = useCallback(() => {
    setIsSaved(prev => !prev);
  }, []);

  const handleOpenSource = useCallback(() => {
    if (article?.link) {
      Linking.openURL(article.link);
    }
  }, [article]);

  if (loading) {
    return (
      <SafeAreaView className="flex-1" style={{ backgroundColor: darkColors.bgScreen }}>
        <StatusBar barStyle="light-content" backgroundColor={darkColors.bgScreen} translucent={false} />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={Primary[600]} />
          <Text className="text-gray-400 mt-3">Đang tải...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!article) {
    return (
      <SafeAreaView className="flex-1" style={{ backgroundColor: darkColors.bgScreen }}>
        <StatusBar barStyle="light-content" backgroundColor={darkColors.bgScreen} translucent={false} />
        <View className="flex-1 items-center justify-center">
          <Text className="text-gray-400">Không tìm thấy tin tức</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} className="mt-4">
            <Text className="font-medium" style={{ color: Brand.advisor }}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={darkColors.bgScreen} translucent={false} />
      <SafeAreaView className="flex-1" style={{ backgroundColor: darkColors.bgScreen }}>
        <LinearGradient colors={[darkColors.bgScreen, darkColors.bgCardAlt]} className="flex-1">
          {/* Header */}
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-white/[0.05]">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="w-10 h-10 items-center justify-center rounded-full bg-white/[0.05]"
            >
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M15 18l-6-6 6-6"
                  stroke={Neutral.white}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </TouchableOpacity>
            <Text className="text-lg font-bold text-white">Chi tiết tin tức</Text>
            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={handleSave}
                className="w-10 h-10 items-center justify-center rounded-full bg-white/[0.05]"
              >
                <Svg width={20} height={20} viewBox="0 0 24 24" fill={isSaved ? Brand.advisor : "none"}>
                  <Path
                    d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"
                    stroke={isSaved ? Brand.advisor : Neutral.white}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleShare}
                className="w-10 h-10 items-center justify-center rounded-full bg-white/[0.05]"
              >
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"
                    stroke={Neutral.white}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
            {/* Time & Source */}
            <View className="px-4 pt-4 pb-2 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                {article.source ? (
                  <LinearGradient
                    colors={Gradients.primaryTeal}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="px-3 py-1 rounded-full"
                  >
                    <Text className="text-white font-semibold text-xs">
                      {article.source}
                    </Text>
                  </LinearGradient>
                ) : null}
              </View>
              <Text className="text-xs font-medium" style={{ color: Brand.advisor }}>{formatTime(article.publishedAt)}</Text>
            </View>

            {/* Title */}
            <View className="px-4 py-2">
              <Text className="text-white text-xl font-bold leading-7">{article.title}</Text>
            </View>

            {/* Tickers */}
            {article.tickers.length > 0 && (
              <View className="px-4 pb-3 flex-row flex-wrap gap-2">
                {article.tickers.map((ticker) => (
                  <LinearGradient
                    key={ticker}
                    colors={Gradients.primaryTeal}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 }}
                  >
                    <Text className="text-xs font-semibold text-white">{ticker}</Text>
                  </LinearGradient>
                ))}
              </View>
            )}

            {/* Featured Image */}
            {article.thumbnailUrl ? (
              <View className="px-4 pb-4">
                <View className="rounded-xl overflow-hidden bg-white/[0.05]">
                  <Image
                    source={{ uri: article.thumbnailUrl }}
                    style={{ width: '100%', height: 220 }}
                    resizeMode="cover"
                  />
                </View>
              </View>
            ) : null}

            {/* Summary */}
            {article.summary ? (
              <View className="px-4 pb-4">
                <View className="bg-white/[0.05] rounded-xl p-4 border border-white/[0.08]">
                  <Text className="text-gray-300 text-base leading-7">{article.summary}</Text>
                </View>
              </View>
            ) : null}

            {/* Ticker Scores */}
            {article.tickerScores.length > 0 && (
              <View className="px-4 pb-4">
                <Text className="text-white font-bold text-base mb-3">Phân tích mã liên quan</Text>
                <View className="space-y-2">
                  {article.tickerScores.map((score) => (
                    <View
                      key={score.ticker}
                      className="bg-white/[0.05] rounded-xl p-3 border border-white/[0.08] flex-row items-center justify-between"
                    >
                      <Text className="text-white font-semibold text-sm">{score.ticker}</Text>
                      <View className="flex-row gap-3">
                        {score.relevanceScore != null && (
                          <View className="items-center">
                            <Text className="text-gray-500 text-[10px]">Liên quan</Text>
                            <Text className="text-xs font-semibold" style={{ color: Brand.advisor }}>
                              {(score.relevanceScore * 100).toFixed(0)}%
                            </Text>
                          </View>
                        )}
                        {score.sentimentScore != null && (
                          <View className="items-center">
                            <Text className="text-gray-500 text-[10px]">Tâm lý</Text>
                            <Text
                              className="text-xs font-semibold"
                              style={{ color: score.sentimentScore > 0 ? Stock.increase : score.sentimentScore < 0 ? Stock.decrease : Stock.reference }}
                            >
                              {score.sentimentScore > 0 ? '+' : ''}{(score.sentimentScore * 100).toFixed(0)}%
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Open Source Link */}
            {article.link ? (
              <View className="px-4 pb-6">
                <TouchableOpacity
                  onPress={handleOpenSource}
                  className="overflow-hidden rounded-xl"
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={Gradients.primaryTeal}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="flex-row items-center justify-center py-3 px-4"
                  >
                    <Text className="text-white font-bold text-sm">Đọc bài gốc</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : null}
          </ScrollView>
        </LinearGradient>
      </SafeAreaView>
    </>
  );
}
