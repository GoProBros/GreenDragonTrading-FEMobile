/**
 * SymbolSearchPanel — Search input + dropdown results panel for the price board screen.
 *
 * Stateless: receives all data via props. Internally only tracks focus state for the
 * border highlight of the input.
 */

import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Text } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Neutral, Primary, darkColors } from '@/constants';
import type { AppColors } from '@/constants';
import type { SymbolSearchResult } from '@/hooks/priceBoard';

interface SymbolSearchPanelProps {
  query: string;
  onChangeQuery: (value: string) => void;
  onClear: () => void;
  results: SymbolSearchResult[];
  isSearching: boolean;
  onSelectResult: (ticker: string) => void;
  placeholder: string;
  colors: AppColors;
}

export const SymbolSearchPanel: React.FC<SymbolSearchPanelProps> = ({
  query,
  onChangeQuery,
  onClear,
  results,
  isSearching,
  onSelectResult,
  placeholder,
  colors,
}) => {
  const [focused, setFocused] = useState(false);
  const trimmed = query.trim();
  const showResultsPanel = trimmed.length > 0 && (results.length > 0 || isSearching);

  return (
    <>
      <View
        className="flex-row items-center rounded-xl px-4 py-2.5 mb-3"
        style={{
          backgroundColor: colors.bgSubtle,
          borderWidth: focused ? 2 : 1,
          borderColor: focused ? Primary[400] : colors.borderSubtle,
        }}
      >
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" style={{ marginRight: 10 }}>
          <Circle cx="11" cy="11" r="8" stroke={focused ? Primary[400] : Neutral.gray400} strokeWidth="2" />
          <Path
            d="M21 21l-4.35-4.35"
            stroke={focused ? Primary[400] : Neutral.gray400}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </Svg>
        <TextInput
          value={query}
          onChangeText={onChangeQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={colors.textPlaceholder}
          className="flex-1 text-[15px]"
          style={{ color: colors.textPrimary, fontSize: 15 }}
        />
        {isSearching ? (
          <ActivityIndicator size="small" color={Primary[400]} style={{ marginLeft: 8 }} />
        ) : query.length > 0 ? (
          <TouchableOpacity onPress={onClear} className="ml-2">
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M18 6L6 18M6 6l12 12"
                stroke={Neutral.gray400}
                strokeWidth="2"
                strokeLinecap="round"
              />
            </Svg>
          </TouchableOpacity>
        ) : null}
      </View>

      {showResultsPanel && (
        <View
          style={{
            backgroundColor: colors.bgElevated ?? darkColors.bgElevated,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.borderSubtle,
            maxHeight: 300,
            overflow: 'hidden',
            marginBottom: 8,
            shadowColor: Neutral.black,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.2,
            shadowRadius: 6,
            elevation: 8,
          }}
        >
          {isSearching && results.length === 0 ? (
            <View style={{ padding: 20, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={Primary[400]} />
            </View>
          ) : (
            <ScrollView keyboardShouldPersistTaps="always" nestedScrollEnabled showsVerticalScrollIndicator={false}>
              {results.map((item, idx) => (
                <TouchableOpacity
                  key={item.ticker}
                  onPress={() => onSelectResult(item.ticker)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    borderBottomWidth: idx < results.length - 1 ? 1 : 0,
                    borderBottomColor: colors.borderFaint,
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={{ width: 72, fontSize: 14, fontWeight: '700', color: Primary[400] }}>{item.ticker}</Text>
                  <Text style={{ flex: 1, fontSize: 13, color: colors.textMuted }} numberOfLines={1}>
                    {item.viCompanyName}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      )}
    </>
  );
};
