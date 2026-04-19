/**
 * WatchlistActionErrorModal — Centered alert modal showing a single error message.
 * Used when watchlist mutations fail (e.g. add ticker / create watchlist).
 */

import React from 'react';
import { View, Text, Modal, TouchableOpacity } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Neutral, Semantic, Gradients } from '@/constants';
import type { AppColors } from '@/constants';

interface WatchlistActionErrorModalProps {
  message: string | null;
  title: string;
  dismissLabel: string;
  onDismiss: () => void;
  colors: AppColors;
}

export const WatchlistActionErrorModal: React.FC<WatchlistActionErrorModalProps> = ({
  message,
  title,
  dismissLabel,
  onDismiss,
  colors,
}) => (
  <Modal visible={!!message} transparent animationType="fade" onRequestClose={onDismiss}>
    <TouchableOpacity
      activeOpacity={1}
      onPress={onDismiss}
      className="flex-1 bg-black/70 justify-center items-center px-6"
    >
      <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()} className="w-full">
        <View
          style={{
            backgroundColor: colors.bgElevated,
            borderRadius: 20,
            padding: 24,
            borderWidth: 1,
            borderColor: 'rgba(239,68,68,0.25)',
          }}
        >
          <View style={{ alignItems: 'center', marginBottom: 16 }}>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: 'rgba(239,68,68,0.12)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
                  fill={Semantic.danger}
                />
              </Svg>
            </View>
          </View>

          <Text
            style={{
              color: colors.textPrimary,
              fontSize: 17,
              fontWeight: '700',
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            {title}
          </Text>

          <Text
            style={{
              color: colors.textMuted,
              fontSize: 14,
              textAlign: 'center',
              lineHeight: 20,
              marginBottom: 24,
            }}
          >
            {message}
          </Text>

          <TouchableOpacity onPress={onDismiss} style={{ borderRadius: 12, overflow: 'hidden' }}>
            <LinearGradient
              colors={[Gradients.dangerDeep[1], Gradients.dangerDeep[0]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ paddingVertical: 13, alignItems: 'center' }}
            >
              <Text style={{ color: Neutral.white, fontSize: 15, fontWeight: '600' }}>{dismissLabel}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </TouchableOpacity>
  </Modal>
);
