/**
 * GroupHubScreen - Trang Group Hub
 */

import React from 'react';
import {
  View,
  Text,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Primary } from '@/constants';

export const GroupHubScreen: React.FC = () => {
  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#0d0d0d" translucent={false} />
      <View style={{ flex: 1, backgroundColor: '#0d0d0d' }}>
        <LinearGradient
          colors={['#0d0d0d', '#1a1a1a']}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ color: Primary[400], fontSize: 24, fontWeight: '700' }}>Sắp ra mắt</Text>
        </LinearGradient>
      </View>
    </>
  );
};
