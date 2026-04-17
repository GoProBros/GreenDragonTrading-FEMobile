/**
 * HomeScreen — Trang chủ với sub-tabs
 * Sub-tabs: Tổng quan | Tin tức | Biểu đồ | Phân tích
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Primary, Neutral, Stock, darkColors } from '@/constants';
import Svg, { Path } from 'react-native-svg';
import { SessionInfoModule } from '@/components/modules/SessionInfoModule';
import { HeatmapModule } from '@/components/modules/HeatmapModule';
import { OrderMatchingModule } from '@/components/modules/OrderMatchingModule';
import { NewsModule } from '@/components/modules/NewsModule';
import { GlobalStockChartModule } from '@/components/modules/GlobalStockChartModule';
import { fetchAllMarketIndices, fetchLiveIndices, type MarketIndexInfo } from '@/services/indexService';
import marketDataService from '@/services/marketDataService';
import type { LiveIndexData } from '@/types/marketData';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useHeaderInsets } from '@/hooks/useHeaderInsets';

const HOME_TABS = ['Tổng quan', 'Tin tức', 'Biểu đồ', 'Phân tích'] as const;
type HomeTab = typeof HOME_TABS[number];

function normalizeIndexCode(rawCode: string | undefined): string {
  const code = (rawCode || '').toUpperCase().replace(/\s+/g, '');
  if (!code) return '';
  if (code === 'VN-INDEX') return 'VNINDEX';
  if (code === 'HNX-INDEX') return 'HNXINDEX';
  if (code === 'UPCOM' || code === 'UPCOMINDEX') return 'HNXUPCOMINDEX';
  return code;
}

function formatIndexVal(val: number): string {
  const ty = val / 1e9;
  if (ty >= 1000) return `${(ty / 1000).toFixed(2)}K Tỷ`;
  return `${ty.toFixed(1)} Tỷ`;
}

/* ─── Market Indices Strip ─── */
const MarketIndicesStrip: React.FC = () => {
  const [indexList, setIndexList] = useState<MarketIndexInfo[]>([]);
  const [indexData, setIndexData] = useState<Map<string, LiveIndexData>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    try {
      const all = await fetchAllMarketIndices().catch(() => [] as MarketIndexInfo[]);
      if (!mountedRef.current) return;
      setIndexList(all);
      const codes = all.map(i => i.code);
      if (codes.length === 0) return;
      const snaps = await fetchLiveIndices(codes).catch(() => [] as LiveIndexData[]);
      if (!mountedRef.current) return;
      const m = new Map<string, LiveIndexData>();
      snaps.forEach(s => { const c = normalizeIndexCode(s.code); if (c) m.set(c, { ...s, code: c }); });
      setIndexData(m);
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  }, []);

  // Effect 1: load initial data once on mount
  useEffect(() => {
    mountedRef.current = true;
    load();
    return () => { mountedRef.current = false; };
  }, [load]);

  // Effect 2: subscribe to realtime updates only when indexList is available
  useEffect(() => {
    if (indexList.length === 0) return;
    const codes = indexList.map(i => normalizeIndexCode(i.code)).filter(Boolean);
    marketDataService.subscribeToIndices(codes).catch(() => {});
    const unsub = marketDataService.onIndexDataReceived((update: LiveIndexData) => {
      const code = normalizeIndexCode(update.code);
      if (!code) return;
      setIndexData(prev => {
        const next = new Map(prev);
        next.set(code, { ...update, code });
        return next;
      });
    });
    return () => {
      marketDataService.unsubscribeFromIndices(codes).catch(() => {});
      unsub();
    };
  }, [indexList]);

  if (isLoading) {
    return (
      <View style={{ height: 76, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="small" color={Primary[400]} />
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8 }}
    >
      {indexList.map(({ code, name }) => {
        const item = indexData.get(code);
        const isUp = (item?.change ?? 0) > 0;
        const isDown = (item?.change ?? 0) < 0;
        const priceColor = isUp ? Stock.increase : isDown ? Stock.decrease : Neutral.white;
        const changeColor = isUp ? Stock.increase : isDown ? Stock.decrease : Neutral.gray400;
        const priceText = item
          ? item.indexValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          : '--';
        const changeText = item ? item.change.toFixed(2) : '--';
        const ratioText = item ? `${item.ratioChange.toFixed(2)}%` : '--';
        const valText = item ? formatIndexVal(item.totalMatchVal) : '--';
        const displayName = name.replace(/^chỉ số\s*/i, '').trim();
        return (
          <View
            key={code}
            style={{
              backgroundColor: 'rgba(255,255,255,0.05)',
              borderRadius: 10,
              minWidth: 138,
              paddingHorizontal: 12,
              paddingVertical: 10,
              alignItems: 'center',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
              <Text style={{ fontSize: 12, color: Neutral.white, fontWeight: '700', marginRight: 5 }} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={{ fontSize: 10, color: Neutral.white, flexShrink: 1 }} numberOfLines={1}>{valText}</Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '700', color: priceColor, letterSpacing: -0.2, marginBottom: 4 }}>
              {priceText}
            </Text>
            <Text style={{ fontSize: 11, fontWeight: '600', color: changeColor }}>
              {changeText}{'  '}{ratioText}
            </Text>
          </View>
        );
      })}
    </ScrollView>
  );
};

/* ─── Coming Soon tab placeholder ─── */
const ComingSoonTab: React.FC<{ label: string }> = ({ label }) => (
  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 }}>
    <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
      <Svg width={36} height={36} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 2l2.4 7.4H22l-6.3 4.6 2.4 7.4L12 16.8 5.9 21.4l2.4-7.4L2 9.4h7.6L12 2z"
          fill={Primary[400]}
        />
      </Svg>
    </View>
    <Text style={{ color: Neutral.white, fontSize: 17, fontWeight: '700', marginBottom: 6 }}>{label}</Text>
    <Text style={{ color: Neutral.gray400, fontSize: 14, textAlign: 'center', paddingHorizontal: 32 }}>
      Tính năng đang được phát triển và sẽ ra mắt sớm
    </Text>
  </View>
);

/* ─── Main Screen ─── */
export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<any>>();
  const [activeTab, setActiveTab] = useState<HomeTab>('Tổng quan');

  const headerTop = useHeaderInsets();

  const handleNewsPress = useCallback((article: { id: number }) => {
    navigation.navigate('NewsDetail', { newsId: article.id });
  }, [navigation]);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={darkColors.bgScreen} translucent={false} />
      <View style={{ flex: 1, backgroundColor: darkColors.bgScreen }}>
        <LinearGradient colors={[darkColors.bgScreen, darkColors.bgCardAlt]} style={{ flex: 1 }}>

          {/* Header */}
          <View style={{ paddingHorizontal: 16, paddingTop: headerTop, paddingBottom: 4 }}>
            <Text style={{ color: Neutral.white, fontSize: 22, fontWeight: '800', letterSpacing: -0.5 }}>
              Trang chủ
            </Text>
          </View>

          {/* Market indices strip */}
          <MarketIndicesStrip />

          {/* Sub-tabs */}
          <View style={{ borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {HOME_TABS.map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <TouchableOpacity
                    key={tab}
                    onPress={() => setActiveTab(tab)}
                    style={{ paddingHorizontal: 20, paddingBottom: 12, paddingTop: 4, position: 'relative' }}
                  >
                    <Text style={{
                      fontSize: 15,
                      fontWeight: isActive ? '700' : '400',
                      color: isActive ? Neutral.white : Neutral.gray400,
                    }}>
                      {tab}
                    </Text>
                    {isActive && (
                      <LinearGradient
                        colors={[Primary[600], '#14b8a6']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={{ position: 'absolute', bottom: -1, left: 0, right: 0, height: 3, borderTopLeftRadius: 2, borderTopRightRadius: 2 }}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Tab content */}
          {activeTab === 'Tổng quan' && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 120 }}
            >
              {/* 3 mức giá — Order Book */}
              <View style={{ marginBottom: 12 }}>
                <Text style={{ color: Neutral.gray400, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                  Sổ lệnh
                </Text>
                <View style={{ backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' }}>
                  <SessionInfoModule />
                </View>
              </View>

              {/* Khớp lệnh */}
              <View style={{ marginBottom: 12 }}>
                <Text style={{ color: Neutral.gray400, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                  Khớp lệnh
                </Text>
                <View style={{ backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' }}>
                  <OrderMatchingModule />
                </View>
              </View>

              {/* Heatmap */}
              <View style={{ marginBottom: 12 }}>
                <Text style={{ color: Neutral.gray400, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                  Bản đồ nhiệt
                </Text>
                <View style={{ backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' }}>
                  <HeatmapModule />
                </View>
              </View>
            </ScrollView>
          )}

          {activeTab === 'Tin tức' && (
            <View style={{ flex: 1 }}>
              <NewsModule onNewsPress={handleNewsPress} />
            </View>
          )}

          {activeTab === 'Biểu đồ' && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 120 }}
            >
              <View style={{ backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' }}>
                <GlobalStockChartModule />
              </View>
            </ScrollView>
          )}

          {activeTab === 'Phân tích' && (
            <ScrollView contentContainerStyle={{ flex: 1 }}>
              <ComingSoonTab label="Phân tích" />
            </ScrollView>
          )}

        </LinearGradient>
      </View>
    </>
  );
};
