/**
 * LogoutConfirmDialog - Custom logout confirmation dialog
 * Dark theme với glass morphism và gradient effects
 */

import React, { useRef, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Animated,
  Dimensions,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Primary, Spacing, Semantic, Neutral, darkColors, Gradients } from '@/constants';

interface LogoutConfirmDialogProps {
  visible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
}

const { width } = Dimensions.get('window');

export const LogoutConfirmDialog: React.FC<LogoutConfirmDialogProps> = ({
  visible,
  onConfirm,
  onCancel,
  isLoading = false,
}) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onCancel}
    >
      <TouchableWithoutFeedback onPress={onCancel}>
        <View style={styles.overlay}>
          <Animated.View
            style={[
              styles.backdrop,
              {
                opacity: fadeAnim,
              },
            ]}
          />
        </View>
      </TouchableWithoutFeedback>

      <View style={styles.container} pointerEvents="box-none">
        <TouchableWithoutFeedback>
          <Animated.View
            style={[
              styles.dialog,
              {
                transform: [{ scale: scaleAnim }],
                opacity: fadeAnim,
              },
            ]}
          >
            {/* Gradient Border Effect */}
            <LinearGradient
              colors={['rgba(239, 68, 68, 0.3)', 'rgba(239, 68, 68, 0.1)', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientBorder}
            >
              <View style={styles.dialogContent}>
                {/* Icon */}
                <View style={styles.iconContainer}>
                  <LinearGradient
                    colors={['rgba(239, 68, 68, 0.2)', 'rgba(239, 68, 68, 0.1)']}
                    style={styles.iconGradient}
                  >
                    <Svg width={48} height={48} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"
                        stroke={Semantic.danger}
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </Svg>
                  </LinearGradient>
                </View>

                {/* Title */}
                <Text style={styles.title}>Đăng xuất</Text>

                {/* Message */}
                <Text style={styles.message}>
                  Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?
                </Text>

                {/* Buttons */}
                <View style={styles.buttonContainer}>
                  {/* Cancel Button */}
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={onCancel}
                    disabled={isLoading}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.05)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.buttonGradient}
                    >
                      <Text style={styles.cancelButtonText}>Hủy</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  {/* Confirm Button */}
                  <TouchableOpacity
                    style={styles.confirmButton}
                    onPress={onConfirm}
                    disabled={isLoading}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={Gradients.dangerDeep}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.buttonGradient}
                    >
                      <Text style={styles.confirmButtonText}>
                        {isLoading ? 'Đang xử lý...' : 'Đăng xuất'}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            </LinearGradient>
          </Animated.View>
        </TouchableWithoutFeedback>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  container: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing[6],
  },
  dialog: {
    width: Math.min(width - 48, 340),
  },
  gradientBorder: {
    borderRadius: 24,
    padding: 1.5,
  },
  dialogContent: {
    backgroundColor: darkColors.bgCardAlt,
    borderRadius: 22,
    padding: Spacing[6],
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: Spacing[4],
  },
  iconGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(239, 68, 68, 0.2)',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: Neutral.white,
    marginBottom: Spacing[2],
    letterSpacing: -0.5,
  },
  message: {
    fontSize: 15,
    color: 'rgba(156, 163, 175, 1)',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing[6],
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: Spacing[3],
    width: '100%',
  },
  cancelButton: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  confirmButton: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: Semantic.danger,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(229, 231, 235, 1)',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Neutral.white,
  },
});
