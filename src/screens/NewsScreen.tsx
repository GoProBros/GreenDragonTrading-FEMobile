/**
 * NewsScreen - Màn hình danh sách tin tức đầy đủ
 * Placeholder cho màn hình tin tức độc lập (nếu cần)
 */

import React from 'react';
import {
  View,
  Text,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import Svg, { Path } from 'react-native-svg';
import { NewsModule } from '@/components/modules/NewsModule';
import { Neutral, darkColors } from '@/constants';
import type { NewsArticleDto } from '@/types/news';

export const NewsScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<any>>();

  const handleNewsPress = (article: NewsArticleDto) => {
    navigation.navigate('NewsDetail', { newsId: article.id });
  };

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
            <Text className="text-lg font-bold text-white">Tin tức</Text>
            <View className="w-10" />
          </View>

          {/* News Module Full Screen */}
          <View className="flex-1 p-4">
            <NewsModule onNewsPress={handleNewsPress} />
          </View>
        </LinearGradient>
      </SafeAreaView>
    </>
  );
};
