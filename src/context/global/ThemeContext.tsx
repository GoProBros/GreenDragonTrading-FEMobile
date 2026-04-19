import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeMode } from '@/types';
import { AppColors, darkColors, lightColors } from '@/constants/appTheme';

const THEME_STORAGE_KEY = 'kafi_theme_mode';

interface ThemeContextType {
  theme: ThemeMode;
  colors: AppColors;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [isReady, setIsReady] = useState(false);

  // Load persisted preference synchronously-ish: resolve before first paint
  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY).then(stored => {
      if (stored === 'light' || stored === 'dark') {
        setTheme(stored);
      }
    }).catch(() => {}).finally(() => {
      setIsReady(true);
    });
  }, []);

  const toggleTheme = () => {
    setTheme(prev => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
      return next;
    });
  };

  const colors = theme === 'dark' ? darkColors : lightColors;

  // Don't render children until theme is resolved so StatusBar never jumps
  // Use a dark View while loading to prevent white flash
  if (!isReady) return <View style={{ flex: 1, backgroundColor: darkColors.bgScreen }} />;

  return (
    <ThemeContext.Provider value={{ theme, colors, isDark: theme === 'dark', toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
