import React, { useEffect } from 'react';
import { StatusBar, ScrollView } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider, LanguageProvider, ModuleProvider, WatchlistProvider, MarketDataProvider, NotificationProvider } from './src/context';
import { AuthProvider } from './src/context/AuthContext';
import { RootNavigator } from './src/navigation';
import { setupPushNotifications } from './src/services/pushNotificationService';
import 'react-native-gesture-handler';
import './global.css';

// Disable Android overscroll glow effect globally
if (ScrollView.defaultProps) {
  ScrollView.defaultProps.overScrollMode = 'never';
} else {
  (ScrollView as any).defaultProps = { overScrollMode: 'never' };
}

export default function App() {
  useEffect(() => {
    void setupPushNotifications();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
            <MarketDataProvider>
              <WatchlistProvider>
                <ModuleProvider>
                  <NotificationProvider>
                    <RootNavigator />
                    <StatusBar barStyle="light-content" backgroundColor="#0d0d0d" translucent={false} />
                  </NotificationProvider>
                </ModuleProvider>
              </WatchlistProvider>
            </MarketDataProvider>
          </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
