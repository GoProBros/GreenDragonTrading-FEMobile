/**
 * NewDirectChatModal — Bottom-sheet to find a user by email and start a direct chat.
 */

import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Neutral, Semantic, Stock, Gradients } from '@/constants';
import { useTheme } from '@/context';

interface NewDirectChatModalProps {
  visible: boolean;
  searchInput: string;
  searchError: string | null;
  isSearching: boolean;
  onChangeSearch: (text: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export const NewDirectChatModal: React.FC<NewDirectChatModalProps> = ({
  visible,
  searchInput,
  searchError,
  isSearching,
  onChangeSearch,
  onSubmit,
  onClose,
}) => {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' }}>
            <TouchableWithoutFeedback>
              <View
                style={{
                  backgroundColor: colors.bgCard,
                  borderTopLeftRadius: 24,
                  borderTopRightRadius: 24,
                  padding: 24,
                  paddingBottom: 40,
                  borderTopWidth: 1,
                  borderTopColor: colors.borderSubtle,
                }}
              >
          <View
            style={{
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: colors.handleBar,
              alignSelf: 'center',
              marginBottom: 22,
            }}
          />

          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Text
              style={{ flex: 1, color: colors.textPrimary, fontSize: 18, fontWeight: '700' }}
            >
              {'Cuộc trò chuyện mới'}
            </Text>
            <TouchableOpacity onPress={onClose} style={{ padding: 6 }}>
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M6 18L18 6M6 6l12 12"
                  stroke={Neutral.gray400}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </Svg>
            </TouchableOpacity>
          </View>

          <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 18, lineHeight: 19 }}>
            {'Nhập email hoặc số điện thoại của người bạn muốn nhắn tin'}
          </Text>

          <View
            style={{
              backgroundColor: colors.bgElevated,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: searchInput.trim() ? 'rgba(6,182,212,0.4)' : colors.borderFaint,
              paddingHorizontal: 16,
              paddingVertical: 14,
              marginBottom: 8,
            }}
          >
            <TextInput
              value={searchInput}
              onChangeText={onChangeSearch}
              placeholder={'Email hoặc số điện thoại...'}
              placeholderTextColor={colors.textPlaceholder}
              style={{ color: colors.textPrimary, fontSize: 15 }}
              autoCapitalize="none"
              keyboardType="email-address"
              returnKeyType="done"
              onSubmitEditing={onSubmit}
              autoFocus
            />
          </View>

          {searchError !== null && (
            <Text style={{ color: Semantic.danger, fontSize: 13, marginBottom: 10 }}>
              {searchError}
            </Text>
          )}

          <TouchableOpacity
            onPress={onSubmit}
            disabled={!searchInput.trim() || isSearching}
            style={{ borderRadius: 14, overflow: 'hidden', marginTop: 10 }}
          >
            <LinearGradient
              colors={
                searchInput.trim() ? Gradients.cyanTeal : [colors.bgElevated, colors.bgElevated]
              }
              style={{ paddingVertical: 14, alignItems: 'center', justifyContent: 'center' }}
            >
              {isSearching ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text
                  style={{
                    color: searchInput.trim() ? 'white' : colors.textMuted,
                    fontSize: 15,
                    fontWeight: '700',
                  }}
                >
                  Bắt đầu trò chuyện
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </TouchableWithoutFeedback>
    </View>
  </TouchableWithoutFeedback>
</KeyboardAvoidingView>
    </Modal>
  );
};
