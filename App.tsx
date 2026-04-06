import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider, LanguageProvider, ModuleProvider, WatchlistProvider, MarketDataProvider } from './src/context';
import { AuthProvider } from './src/context/AuthContext';
import { RootNavigator } from './src/navigation';
import 'react-native-gesture-handler';
import './global.css';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
            <MarketDataProvider>
              <WatchlistProvider>
                <ModuleProvider>
                  <RootNavigator />
                  <StatusBar style="auto" />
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
