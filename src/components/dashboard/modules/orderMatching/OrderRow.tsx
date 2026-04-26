/**
 * OrderRow — memoized trade row for OrderMatchingModule
 */

import React, { memo } from 'react';
import { View, Text } from 'react-native';
import { Primary, Neutral, Stock, Semantic } from '@/constants';
import { fmtPrice, getPriceColor } from './orderMatchingUtils';

export interface Trade {
  id: number;
  time: string;
  price: number;
  volume: number;
  side: 'B' | 'S' | 'N';
}

interface OrderRowProps {
  trade: Trade;
  refPrice: number;
  ceiling: number;
  floor: number;
}

export const OrderRow: React.FC<OrderRowProps> = memo(({ trade, refPrice, ceiling, floor }) => {
  const isBuy = trade.side === 'B';
  const isSell = trade.side === 'S';
  const pColor = getPriceColor(trade.price, refPrice, ceiling, floor);
  const vColor = isBuy ? Primary[300] : isSell ? Semantic.dangerLight : Neutral.gray400;
  const bgColor = isBuy
    ? 'rgba(22,101,52,0.45)'
    : isSell
    ? 'rgba(153,27,27,0.45)'
    : 'transparent';

  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center',
      height: 30, borderRadius: 4, marginBottom: 2,
      overflow: 'hidden',
      backgroundColor: bgColor,
    }}>
      <Text style={{ width: 74, fontSize: 11, color: Neutral.gray400, fontVariant: ['tabular-nums'], paddingLeft: 4 }}>
        {trade.time}
      </Text>
      <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: pColor, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
        {fmtPrice(trade.price)}
      </Text>
      <Text style={{ flex: 1, fontSize: 12, color: vColor, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
        {trade.volume.toLocaleString('vi-VN')}
      </Text>
      <View style={{ width: 44, alignItems: 'flex-end', paddingRight: 4 }}>
        <View style={{
          backgroundColor: isBuy ? Stock.increase + '33' : isSell ? Stock.decrease + '33' : 'transparent',
          borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1,
        }}>
          <Text style={{
            fontSize: 10, fontWeight: '700', letterSpacing: 0.5,
            color: isBuy ? Stock.increase : isSell ? Stock.decrease : Neutral.gray500,
          }}>
            {isBuy ? 'MUA' : isSell ? 'BÁN' : '—'}
          </Text>
        </View>
      </View>
    </View>
  );
});
