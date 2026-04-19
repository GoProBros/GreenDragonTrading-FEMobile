/**
 * useHeatmapZoom — Pinch + 2-finger pan gesture state for the heatmap treemap.
 *
 * Exposes Animated values, gesture event handlers, and a reset action.
 */

import { useCallback, useRef, useState } from 'react';
import { Animated } from 'react-native';
import {
  State as GestureState,
  type PanGestureHandlerStateChangeEvent,
  type PinchGestureHandlerStateChangeEvent,
} from 'react-native-gesture-handler';

const MAX_SCALE = 5;
const MIN_SCALE = 1;
const ZOOM_THRESHOLD = 1.05;

export interface UseHeatmapZoomResult {
  isZoomed: boolean;
  baseScale: Animated.Value;
  pinchScale: Animated.Value;
  mapScale: Animated.AnimatedMultiplication<number>;
  translateX: Animated.Value;
  translateY: Animated.Value;
  onPinchGestureEvent: (...args: unknown[]) => void;
  onPinchStateChange: (e: PinchGestureHandlerStateChangeEvent) => void;
  onPanGestureEvent: (...args: unknown[]) => void;
  onPanStateChange: (e: PanGestureHandlerStateChangeEvent) => void;
  resetZoom: () => void;
}

export const useHeatmapZoom = (): UseHeatmapZoomResult => {
  const baseScale = useRef(new Animated.Value(1)).current;
  const pinchScale = useRef(new Animated.Value(1)).current;
  const mapScale = useRef(Animated.multiply(baseScale, pinchScale)).current;
  const lastScaleRef = useRef(1);

  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const lastOffsetRef = useRef({ x: 0, y: 0 });

  const [isZoomed, setIsZoomed] = useState(false);

  const onPinchGestureEvent = Animated.event(
    [{ nativeEvent: { scale: pinchScale } }],
    { useNativeDriver: true },
  );

  const onPinchStateChange = useCallback(
    (e: PinchGestureHandlerStateChangeEvent) => {
      if (e.nativeEvent.oldState === GestureState.ACTIVE) {
        const next = Math.max(MIN_SCALE, Math.min(lastScaleRef.current * e.nativeEvent.scale, MAX_SCALE));
        lastScaleRef.current = next;
        baseScale.setValue(next);
        pinchScale.setValue(1);
        setIsZoomed(next > ZOOM_THRESHOLD);
      }
    },
    [baseScale, pinchScale],
  );

  const onPanGestureEvent = Animated.event(
    [{ nativeEvent: { translationX: translateX, translationY: translateY } }],
    { useNativeDriver: true },
  );

  const onPanStateChange = useCallback(
    (e: PanGestureHandlerStateChangeEvent) => {
      if (e.nativeEvent.oldState === GestureState.ACTIVE) {
        lastOffsetRef.current.x += e.nativeEvent.translationX;
        lastOffsetRef.current.y += e.nativeEvent.translationY;
        translateX.setOffset(lastOffsetRef.current.x);
        translateX.setValue(0);
        translateY.setOffset(lastOffsetRef.current.y);
        translateY.setValue(0);
      }
    },
    [translateX, translateY],
  );

  const resetZoom = useCallback(() => {
    lastScaleRef.current = 1;
    baseScale.setValue(1);
    pinchScale.setValue(1);
    lastOffsetRef.current = { x: 0, y: 0 };
    translateX.setOffset(0);
    translateX.setValue(0);
    translateY.setOffset(0);
    translateY.setValue(0);
    setIsZoomed(false);
  }, [baseScale, pinchScale, translateX, translateY]);

  return {
    isZoomed,
    baseScale,
    pinchScale,
    mapScale,
    translateX,
    translateY,
    onPinchGestureEvent,
    onPinchStateChange,
    onPanGestureEvent,
    onPanStateChange,
    resetZoom,
  };
};
