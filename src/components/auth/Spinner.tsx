/**
 * Spinner — Generic rotating circle for loading states inside auth screens.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { Neutral } from '@/constants';

interface SpinnerProps {
  size?: number;
  borderWidth?: number;
}

export const Spinner: React.FC<SpinnerProps> = ({ size = 20, borderWidth = 3 }) => {
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 800,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [spinValue]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={[
        styles.spinner,
        { width: size, height: size, borderRadius: size / 2, borderWidth },
        { transform: [{ rotate: spin }] },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  spinner: {
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderTopColor: Neutral.white,
  },
});
