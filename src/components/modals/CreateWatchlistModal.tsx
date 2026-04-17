/**
 * CreateWatchlistModal
 * Modal để tạo danh mục mới
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Neutral, Primary, Semantic, darkColors } from '@/constants';

interface CreateWatchlistModalProps {
  visible: boolean;
  onClose: () => void;
  onCreate: (name: string) => Promise<boolean>;
}

export const CreateWatchlistModal: React.FC<CreateWatchlistModalProps> = ({
  visible,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!name.trim()) {
      setError('Vui lòng nhập tên danh mục');
      return;
    }

    setIsCreating(true);
    setError(null);

    const success = await onCreate(name.trim());

    setIsCreating(false);

    if (success) {
      setName('');
      onClose();
    } else {
      setError('Không thể tạo danh mục. Vui lòng thử lại.');
    }
  };

  const handleClose = () => {
    setName('');
    setError(null);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View className="flex-1 bg-black/70 items-center justify-center px-6">
          <TouchableWithoutFeedback>
            <View className="rounded-2xl w-full max-w-md border border-white/[0.1]" style={{ backgroundColor: darkColors.bgCardAlt }}>
              {/* Header */}
              <View className="px-6 pt-6 pb-4 border-b border-white/[0.05]">
                <View className="flex-row items-center justify-between">
                  <Text className="text-xl font-bold text-white">Tạo danh mục mới</Text>
                  <TouchableOpacity onPress={handleClose} className="w-8 h-8 items-center justify-center">
                    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M18 6L6 18M6 6l12 12"
                        stroke={Neutral.gray300}
                        strokeWidth={2}
                        strokeLinecap="round"
                      />
                    </Svg>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Content */}
              <View className="px-6 py-6">
                <Text className="text-gray-400 text-[14px] mb-3">Tên danh mục</Text>
                <View className={`bg-white/[0.08] rounded-xl px-4 py-3 border ${error ? 'border-red-500' : 'border-white/[0.1]'}`}>
                  <TextInput
                    value={name}
                    onChangeText={(text) => {
                      setName(text);
                      setError(null);
                    }}
                    placeholder="Ví dụ: Danh mục yêu thích"
                    placeholderTextColor={Neutral.gray500}
                    className="text-white text-[15px]"
                    style={{ color: Neutral.white }}
                    autoFocus
                    maxLength={50}
                  />
                </View>
                
                {error && (
                  <View className="mt-2 flex-row items-center">
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" style={{ marginRight: 6 }}>
                      <Path
                        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
                        fill={Semantic.danger}
                      />
                    </Svg>
                    <Text className="text-red-500 text-[13px]">{error}</Text>
                  </View>
                )}

                <Text className="text-gray-500 text-[12px] mt-2">
                  {name.length}/50 ký tự
                </Text>
              </View>

              {/* Actions */}
              <View className="px-6 pb-6 flex-row gap-3">
                <TouchableOpacity
                  onPress={handleClose}
                  disabled={isCreating}
                  className="flex-1 bg-white/[0.05] rounded-xl py-3.5 border border-white/[0.1]"
                >
                  <Text className="text-white text-[15px] font-semibold text-center">Hủy</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleCreate}
                  disabled={isCreating || !name.trim()}
                  className="flex-1 overflow-hidden rounded-xl"
                >
                  <LinearGradient
                    colors={isCreating || !name.trim() ? ['#333333', '#444444'] : [Primary[600], '#14b8a6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    className="py-3.5 items-center justify-center"
                  >
                    {isCreating ? (
                      <ActivityIndicator color={Neutral.white} />
                    ) : (
                      <Text className="text-white text-[15px] font-semibold">Tạo</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};
