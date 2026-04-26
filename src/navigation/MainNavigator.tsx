/**
 * MainNavigator — Bottom Tab navigator (thin shell).
 */

import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { PriceBoardScreen, DashboardScreen, AIScreen, GroupHubScreen } from '@/screens';
import type { MainTabParamList } from '@/types';
import { CustomTabBar } from './CustomTabBar';

const Tab = createBottomTabNavigator<MainTabParamList>();

export const MainNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="PriceBoard" component={PriceBoardScreen} options={{ tabBarLabel: 'Bảng giá' }} />
      <Tab.Screen name="AI" component={AIScreen} options={{ tabBarLabel: 'AI' }} />
      <Tab.Screen name="GroupHub" component={GroupHubScreen} options={{ tabBarLabel: 'Groups' }} />
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ tabBarLabel: 'Dashboard' }} />
    </Tab.Navigator>
  );
};
