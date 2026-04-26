/**
 * Tab bar icon SVG components for MainNavigator.
 */

import React from 'react';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { Primary, Neutral, Accent, Stock, Gradients } from '@/constants';
import { useTheme } from '@/context';

export const DashboardIcon: React.FC<{ focused: boolean; size: number }> = ({ focused, size }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"
      fill={focused ? Primary[400] : 'rgba(156, 163, 175, 0.6)'}
    />
  </Svg>
);

export const AIIcon: React.FC<{ focused: boolean; size: number }> = ({ focused, size }) => {
  const { colors } = useTheme();
  const iconColor = focused ? Neutral.white : colors.iconMuted;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2l2.4 7.4H22l-6.3 4.6 2.4 7.4L12 16.8 5.9 21.4l2.4-7.4L2 9.4h7.6L12 2z"
        fill={iconColor}
      />
      <Path
        d="M6 2l1 3H4l2.5 1.8L5.5 10 8 8.2 10.5 10 9.5 6.8 12 5H9l-1-3-1 3H4l2.5 1.8z"
        fill={iconColor}
        opacity="0.6"
      />
    </Svg>
  );
};

export const GroupHubIcon: React.FC<{ focused: boolean; size: number }> = ({ focused, size }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"
      fill={focused ? Primary[400] : 'rgba(156, 163, 175, 0.6)'}
    />
  </Svg>
);

export const DashboardIconV2: React.FC<{ focused: boolean; size: number }> = ({ focused, size }) => {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"
        fill={focused ? Neutral.white : colors.iconMuted}
      />
    </Svg>
  );
};

export const HexagonBackground: React.FC = () => (
  <Svg width="44" height="44" viewBox="0 0 44 44" style={{ position: 'absolute' }}>
    <Defs>
      <SvgLinearGradient id="hexGradient" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={Accent[500]} />
        <Stop offset="1" stopColor={Gradients.accentPink[1]} />
      </SvgLinearGradient>
    </Defs>
    <Path
      d="M22 2L38.5 12V32L22 42L5.5 32V12L22 2Z"
      fill="url(#hexGradient)"
    />
  </Svg>
);

export const RhombusBackground: React.FC = () => (
  <Svg width="44" height="44" viewBox="0 0 44 44" style={{ position: 'absolute' }}>
    <Defs>
      <SvgLinearGradient id="rhombusGradient" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={Stock.floor} />
        <Stop offset="1" stopColor={Gradients.cyanTeal[1]} />
      </SvgLinearGradient>
    </Defs>
    <Path
      d="M22 4L40 22L22 40L4 22Z"
      fill="url(#rhombusGradient)"
    />
  </Svg>
);
