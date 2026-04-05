/**
 * MoreScreen - Trang More (tạm thời để trống)
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Primary } from '@/constants';
import { useTheme } from '@/context/ThemeContext';

export const MoreScreen: React.FC = () => {
  const { colors } = useTheme();
  return (
    <>
      <StatusBar barStyle={colors.statusBarStyle as any} backgroundColor={colors.statusBarBg} />
      <SafeAreaView style={[styles.container, { backgroundColor: colors.bgScreen }]}>
        <LinearGradient
          colors={colors.gradientScreen as any}
          style={styles.gradient}
        >
          <View style={styles.content}>
            <Text style={styles.placeholder}>More Content</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholder: {
    fontSize: 24,
    fontWeight: '600',
    color: Primary[400],
  },
});
