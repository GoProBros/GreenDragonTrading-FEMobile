/**
 * HeatmapTreemap — Pure renderer for sector + stock rectangles produced by squarify.
 */

import React from 'react';
import { Animated, Text, TouchableOpacity, View } from 'react-native';
import {
  PanGestureHandler,
  PinchGestureHandler,
  type PanGestureHandlerStateChangeEvent,
  type PinchGestureHandlerStateChangeEvent,
} from 'react-native-gesture-handler';
import { CELL_GAP, SECTOR_HEADER_H, type PlacedNode } from './squarify';
import { getCellColor } from './heatmapColors';
import type { HeatmapItem } from '@/services/rest';

interface HeatmapTreemapProps {
  width: number;
  height: number;
  sectorRects: PlacedNode[];
  stockRects: PlacedNode[];
  itemsMap: Map<string, HeatmapItem>;
  isZoomed: boolean;
  mapScale: Animated.AnimatedMultiplication<number>;
  translateX: Animated.Value;
  translateY: Animated.Value;
  onPinchGestureEvent: (...args: unknown[]) => void;
  onPinchStateChange: (e: PinchGestureHandlerStateChangeEvent) => void;
  onPanGestureEvent: (...args: unknown[]) => void;
  onPanStateChange: (e: PanGestureHandlerStateChangeEvent) => void;
  onStockPress: (ticker: string) => void;
}

export const HeatmapTreemap: React.FC<HeatmapTreemapProps> = ({
  width,
  height,
  sectorRects,
  stockRects,
  itemsMap,
  isZoomed,
  mapScale,
  translateX,
  translateY,
  onPinchGestureEvent,
  onPinchStateChange,
  onPanGestureEvent,
  onPanStateChange,
  onStockPress,
}) => {
  return (
    <PanGestureHandler
      onGestureEvent={onPanGestureEvent}
      onHandlerStateChange={onPanStateChange}
      minPointers={2}
      maxPointers={2}
      enabled={isZoomed}
    >
      <Animated.View>
        <PinchGestureHandler
          onGestureEvent={onPinchGestureEvent}
          onHandlerStateChange={onPinchStateChange}
        >
          <Animated.View
            style={[
              { width: width || '100%', height },
              { transform: [{ translateX }, { translateY }, { scale: mapScale }] },
            ]}
          >
            {sectorRects.map((sec) => (
              <View
                key={`sec-${sec.id}`}
                style={{
                  position: 'absolute',
                  left: sec.x,
                  top: sec.y,
                  width: Math.max(sec.w, 0),
                  height: Math.max(sec.h, 0),
                  backgroundColor: 'rgba(13, 13, 13, 0.95)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.1)',
                  overflow: 'hidden',
                }}
              >
                {sec.w > 40 && (
                  <Text
                    style={{
                      color: 'rgba(255,255,255,0.55)',
                      fontSize: Math.min(11, Math.max(8, sec.w / 12)),
                      fontWeight: '600',
                      paddingHorizontal: 3,
                      paddingTop: 2,
                      lineHeight: SECTOR_HEADER_H - 2,
                    }}
                    numberOfLines={1}
                  >
                    {sec.id}
                  </Text>
                )}
              </View>
            ))}

            {stockRects.map((rect) => {
              const item = itemsMap.get(rect.id);
              const pct = item?.changePercent ?? 0;
              const color = getCellColor(pct);
              const cw = Math.max(rect.w - CELL_GAP * 2, 0);
              const ch = Math.max(rect.h - CELL_GAP * 2, 0);
              const showTicker = cw >= 28 && ch >= 14;
              const showPct = cw >= 34 && ch >= 28;

              return (
                <TouchableOpacity
                  key={`stk-${rect.id}`}
                  onPress={() => onStockPress(rect.id)}
                  activeOpacity={0.75}
                  style={{
                    position: 'absolute',
                    left: rect.x + CELL_GAP,
                    top: rect.y + CELL_GAP,
                    width: cw,
                    height: ch,
                    backgroundColor: color,
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  {showTicker && (
                    <Text
                      style={{
                        color: 'white',
                        fontSize: Math.min(11, Math.max(7, cw / 5)),
                        fontWeight: '700',
                        lineHeight: Math.min(14, ch * 0.45),
                        textShadowColor: 'rgba(0,0,0,0.4)',
                        textShadowOffset: { width: 0, height: 1 },
                        textShadowRadius: 2,
                      }}
                      numberOfLines={1}
                    >
                      {rect.id}
                    </Text>
                  )}
                  {showPct && (
                    <Text
                      style={{
                        color: 'rgba(255,255,255,0.92)',
                        fontSize: Math.min(9, Math.max(7, cw / 6)),
                        lineHeight: 11,
                        textShadowColor: 'rgba(0,0,0,0.3)',
                        textShadowOffset: { width: 0, height: 1 },
                        textShadowRadius: 2,
                      }}
                      numberOfLines={1}
                    >
                      {pct >= 0 ? '+' : ''}
                      {pct.toFixed(2)}%
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </Animated.View>
        </PinchGestureHandler>
      </Animated.View>
    </PanGestureHandler>
  );
};
