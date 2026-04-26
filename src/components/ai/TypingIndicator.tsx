/**
 * TypingIndicator — animated 3-dot indicator while AI is composing a reply.
 */

import React, { useEffect, useRef } from 'react';
import { View, Animated } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/context';
import { Semantic } from '@/constants';

export const TypingIndicator: React.FC = () => {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  const { colors } = useTheme();

  useEffect(() => {
    const animations = dots.map((anim, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 180),
          Animated.timing(anim, { toValue: 1, duration: 350, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration: 350, useNativeDriver: true }),
          Animated.delay((2 - i) * 180),
        ]),
      ),
    );
    animations.forEach(a => a.start());
    return () => animations.forEach(a => a.stop());
  }, []);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 }}>
      <View style={{
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: '#ef444433',
        alignItems: 'center', justifyContent: 'center', marginRight: 10,
      }}>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill={Semantic.danger} opacity="0.3" />
          <Path d="M9 9h2v2H9V9zm4 0h2v2h-2V9zm-2 4h2v2h-2v-2z" fill={Semantic.dangerLight} />
        </Svg>
      </View>
      <View style={{
        backgroundColor: colors.bgElevated, borderRadius: 16, borderTopLeftRadius: 4,
        paddingHorizontal: 14, paddingVertical: 12,
        borderWidth: 1, borderColor: colors.borderFaint,
        flexDirection: 'row', alignItems: 'center', gap: 5,
      }}>
        {dots.map((anim, i) => (
          <Animated.View key={i} style={{
            width: 7, height: 7, borderRadius: 3.5,
            backgroundColor: Semantic.dangerMid,
            opacity: anim,
            transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
          }} />
        ))}
      </View>
    </View>
  );
};
