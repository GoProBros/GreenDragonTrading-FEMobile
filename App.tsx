import React, { useEffect } from 'react';
import { StatusBar, ScrollView } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  ThemeProvider,
  LanguageProvider,
  ModuleProvider,
  WatchlistProvider,
  MarketDataProvider,
  NotificationProvider,
  AuthProvider,
} from './src/context';
import { RootNavigator } from './src/navigation';
import { setupPushNotifications } from './src/services/notification';
import 'react-native-gesture-handler';
import './global.css';

// Disable Android overscroll glow effect globally.
// `defaultProps` is no longer part of the public ScrollView typings, so we
// cast through a narrowly-typed shape rather than `any`.
type ScrollViewWithDefaults = typeof ScrollView & {
  defaultProps?: { overScrollMode?: 'auto' | 'always' | 'never' };
};
const ScrollViewMutable = ScrollView as ScrollViewWithDefaults;
if (ScrollViewMutable.defaultProps) {
  ScrollViewMutable.defaultProps.overScrollMode = 'never';
} else {
  ScrollViewMutable.defaultProps = { overScrollMode: 'never' };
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
