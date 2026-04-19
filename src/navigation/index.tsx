import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import type { LinkingOptions } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { MainNavigator } from './MainNavigator';
import {
  LoginScreen,
  RegisterScreen,
  NotificationScreen,
  UserProfileScreen,
  AddModuleScreen,
  StockDetailScreen,
  AIChatHistoryScreen,
  ChatConversationScreen,
  NewsDetailScreen,
} from '@/screens';
import { RootStackParamList, AuthStackParamList } from '@/types';
import { useAuth } from '@/context';
import { darkColors, Primary } from '@/constants';

const RootStack = createStackNavigator<RootStackParamList>();
const AuthStack = createStackNavigator<AuthStackParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['kafistock://', 'https://kafistock.com'],
  config: {
    screens: {
      Auth: 'auth',
      Main: {
        screens: {
          PriceBoard: 'price-board',
          AI: 'ai',
          GroupHub: 'group-hub',
          Dashboard: 'dashboard',
        },
      },
      StockDetail: 'stock/:ticker',
      AIChatHistory: 'ai/history',
      ChatConversation: 'chat/:sessionId',
      Notification: 'notifications',
      UserProfile: 'profile',
      NewsDetail: 'news/:newsId',
    },
  },
};

const RootStack = createStackNavigator<RootStackParamList>();
const AuthStack = createStackNavigator<AuthStackParamList>();

const AuthNavigator: React.FC = () => {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
};

const RootNavigatorContent: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  // Show loading screen while checking auth status on cold start
  // This prevents the Auth→Main navigation flip that corrupts Android native stack
  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: darkColors.bgScreen, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={Primary[600]} />
      </View>
    );
  }

  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        <RootStack.Screen name="Auth" component={AuthNavigator} />
      ) : (
        <>
          <RootStack.Screen name="Main" component={MainNavigator} />
          <RootStack.Screen name="Notification" component={NotificationScreen} />
          <RootStack.Screen name="UserProfile" component={UserProfileScreen} />
          <RootStack.Screen name="AddModule" component={AddModuleScreen} />
          <RootStack.Screen name="AIChatHistory" component={AIChatHistoryScreen} />
          <RootStack.Screen name="StockDetail" component={StockDetailScreen} />
          <RootStack.Screen name="ChatConversation" component={ChatConversationScreen} />
          <RootStack.Screen name="NewsDetail" component={NewsDetailScreen} />
        </>
      )}
    </RootStack.Navigator>
  );
};

export const RootNavigator: React.FC = () => {
  return (
    <NavigationContainer linking={linking}>
      <RootNavigatorContent />
    </NavigationContainer>
  );
};
