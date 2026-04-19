import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { View } from 'react-native';
import { darkColors } from '@/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { vi } from '@/i18n/vi';
import { en } from '@/i18n/en';
import type { Translations } from '@/i18n/vi';

const LANGUAGE_STORAGE_KEY = 'kafi_language';

export type Locale = 'vi' | 'en';

const locales: Record<Locale, Translations> = { vi, en };

interface LanguageContextType {
  locale: Locale;
  strings: Translations;
  setLocale: (locale: Locale) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>('vi');
  const [isReady, setIsReady] = useState(false);

  // Load persisted preference on mount
  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY).then(stored => {
      if (stored === 'vi' || stored === 'en') {
        setLocaleState(stored);
      }
    }).catch(() => {}).finally(() => {
      setIsReady(true);
    });
  }, []);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next).catch(() => {});
  };

  // Don't render children until locale is resolved so tab labels never jump
  if (!isReady) return <View style={{ flex: 1, backgroundColor: darkColors.bgScreen }} />;

  return (
    <LanguageContext.Provider value={{ locale, strings: locales[locale], setLocale }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
