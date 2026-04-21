/**
 * CreateWatchlistModal — Centered modal with a single text input + Cancel/Confirm buttons.
 * The parent owns submit state; this component is purely presentational and stateless
 * for the input (controlled via `name` / `onChangeName`).
 */

import React from 'react';
import { View, Text, Modal, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Neutral, Primary, Gradients } from '@/constants';
import type { AppColors } from '@/constants';

interface CreateWatchlistModalProps {
  visible: boolean;
  name: string;
  onChangeName: (value: string) => void;
  isSubmitting: boolean;
  title: string;
  inputLabel: string;
  placeholder: string;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  colors: AppColors;
}

export const CreateWatchlistModal: React.FC<CreateWatchlistModalProps> = ({
  visible,
  name,
  onChangeName,
  isSubmitting,
  title,
  inputLabel,
  placeholder,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
  colors,
}) => {
  const trimmed = name.trim();
  const canSubmit = trimmed.length > 0 && !isSubmitting;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={onCancel}
        className="flex-1 bg-black/70 justify-center items-center px-6"
      >
        <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()} className="w-full">
          <View
            className="rounded-2xl p-6 border"
            style={{ backgroundColor: colors.bgCard, borderColor: colors.borderMedium }}
          >
            <Text className="text-xl font-bold mb-6" style={{ color: colors.textPrimary }}>{title}</Text>

            <View className="mb-6">
              <Text className="text-[14px] mb-2" style={{ color: colors.textMuted }}>{inputLabel}</Text>
              <View
                className="rounded-xl px-4 py-3 border"
                style={{ backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle }}
              >
                <TextInput
                  value={name}
                  onChangeText={onChangeName}
                  placeholder={placeholder}
                  placeholderTextColor={colors.textPlaceholder}
                  className="text-[15px]"
                  style={{ color: colors.textPrimary }}
                  autoFocus
                />
              </View>
            </View>

            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={onCancel}
                className="flex-1 overflow-hidden rounded-xl"
                disabled={isSubmitting}
              >
                <LinearGradient
                  colors={Gradients.disabledDark}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  className="py-3.5"
                >
                  <Text className="text-center font-semibold text-[15px]" style={{ color: colors.textPrimary }}>
                    {cancelLabel}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onConfirm}
                className="flex-1 overflow-hidden rounded-xl"
                disabled={!canSubmit}
              >
                <LinearGradient
                  colors={canSubmit ? Gradients.primaryTeal : [Neutral.gray700, Neutral.gray600]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  className="py-3.5"
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color={Neutral.white} />
                  ) : (
                    <Text className="text-white text-center font-semibold text-[15px]">{confirmLabel}</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};
