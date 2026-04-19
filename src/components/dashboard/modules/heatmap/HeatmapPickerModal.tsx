/**
 * HeatmapPickerModal — Reusable options modal for index, exchange, sector, watchlist.
 */

import React from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Neutral, Primary, darkColors } from '@/constants';

export interface PickerOption<T> {
  value: T;
  label: string;
  meta?: string;
}

interface HeatmapPickerModalProps<T> {
  visible: boolean;
  title: string;
  options: PickerOption<T>[];
  selected: T;
  isLoading?: boolean;
  emptyText?: string;
  scrollable?: boolean;
  onSelect: (value: T) => void;
  onClose: () => void;
}

export function HeatmapPickerModal<T>({
  visible,
  title,
  options,
  selected,
  isLoading = false,
  emptyText,
  scrollable = false,
  onSelect,
  onClose,
}: HeatmapPickerModalProps<T>): React.ReactElement {
  const renderRow = (opt: PickerOption<T>) => {
    const isActive = opt.value === selected;
    return (
      <TouchableOpacity
        key={String(opt.value)}
        onPress={() => {
          onSelect(opt.value);
          onClose();
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 14,
          paddingVertical: 11,
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(255,255,255,0.04)',
          backgroundColor: isActive ? `${Primary[500]}18` : 'transparent',
        }}
      >
        <View>
          <Text style={{ color: isActive ? Primary[400] : Neutral.gray400, fontSize: 13 }}>
            {opt.label}
          </Text>
          {opt.meta && (
            <Text style={{ color: Neutral.gray600, fontSize: 10, marginTop: 1 }}>{opt.meta}</Text>
          )}
        </View>
        {isActive && <Text style={{ color: Primary[400], fontSize: 16 }}>✓</Text>}
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.6)',
          justifyContent: 'center',
          paddingHorizontal: 24,
        }}
        activeOpacity={1}
        onPress={onClose}
      >
        <View
          style={{
            backgroundColor: darkColors.bgScreen,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.12)',
            overflow: 'hidden',
          }}
        >
          <Text
            style={{
              color: 'white',
              fontWeight: '700',
              fontSize: 14,
              padding: 14,
              borderBottomWidth: 1,
              borderBottomColor: 'rgba(255,255,255,0.07)',
            }}
          >
            {title}
          </Text>

          {isLoading ? (
            <View style={{ padding: 30, alignItems: 'center' }}>
              <ActivityIndicator color={Primary[400]} />
            </View>
          ) : scrollable ? (
            <ScrollView style={{ maxHeight: 350 }} keyboardShouldPersistTaps="handled">
              {options.map(renderRow)}
              {options.length === 0 && emptyText && (
                <Text
                  style={{
                    color: Neutral.gray600,
                    fontSize: 12,
                    padding: 16,
                    textAlign: 'center',
                  }}
                >
                  {emptyText}
                </Text>
              )}
            </ScrollView>
          ) : (
            options.map(renderRow)
          )}
        </View>
      </TouchableOpacity>
    </Modal>
  );
}
