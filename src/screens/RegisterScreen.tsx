/**
 * RegisterScreen - Màn hình đăng ký tài khoản
 * Dark theme với gradient animations và particle effects
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  ImageBackground,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaskedView from '@react-native-masked-view/masked-view';
import { StackNavigationProp } from '@react-navigation/stack';
import { AuthStackParamList } from '@/types';
import { Spacing, Primary, Neutral, Semantic, darkColors } from '@/constants';
import { useAuth } from '@/context/AuthContext';
import { validateRegisterForm, parseBackendValidationErrors } from '@/utils/validation';

type RegisterScreenNavigationProp = StackNavigationProp<AuthStackParamList, 'Register'>;

interface RegisterScreenProps {
  navigation: RegisterScreenNavigationProp;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({ navigation }) => {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [policyModalVisible, setPolicyModalVisible] = useState(false);
  const [policyTab, setPolicyTab] = useState<'privacy' | 'terms' | 'security'>('privacy');

  const openPolicy = (tab: 'privacy' | 'terms' | 'security') => {
    setPolicyTab(tab);
    setPolicyModalVisible(true);
  };

  const handleRegister = async () => {
    // Clear previous errors
    setErrors({});
    setSuccessMessage('');

    // Check terms agreement first
    if (!agreeTerms) {
      setErrors({ general: 'Vui lòng đồng ý với điều khoản dịch vụ' });
      return;
    }

    // Client-side validation
    const validation = validateRegisterForm({
      email,
      password,
      fullName,
      phoneNumber,
      confirmPassword,
    });
    
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setIsLoading(true);
    
    try {
      const result = await register({
        email,
        password,
        fullName,
        phoneNumber,
      });

      if (result.success) {
        setSuccessMessage(result.message);
        // Chuyển về màn hình login sau 2s
        setTimeout(() => {
          navigation.navigate('Login');
        }, 2000);
      } else {
        // Parse backend validation errors if available
        if (result.validationErrors) {
          const backendErrors = parseBackendValidationErrors(result.validationErrors);
          setErrors(backendErrors);
        } else {
          setErrors({ general: result.message });
        }
      }
    } catch (error: any) {
      setErrors({ general: error.message || 'Đã xảy ra lỗi khi đăng ký' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={darkColors.statusBarBg} />
      <View style={styles.container}>
        {/* Background Image with overlay */}
        <ImageBackground
          source={require('../../assets/images/LoginBackground.jpg')}
          style={styles.backgroundImage}
          resizeMode="cover"
        >
          <LinearGradient
            colors={['rgba(13, 13, 13, 0.4)', 'rgba(13, 13, 13, 0.85)']}
            style={StyleSheet.absoluteFill}
          />
        </ImageBackground>

        <KeyboardAvoidingView
          style={styles.content}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View>
              {/* Header with Gradient Text */}
              <View style={styles.header}>
                <MaskedView
                  maskElement={
                    <Text style={[styles.title, { backgroundColor: 'transparent' }]}>
                      Tạo tài khoản mới
                    </Text>
                  }
                >
                  <LinearGradient
                    colors={[Neutral.white, Primary[400], Primary[500]]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={[styles.title, { opacity: 0 }]}>
                      Tạo tài khoản mới
                    </Text>
                  </LinearGradient>
                </MaskedView>
                <Text style={styles.subtitle}>
                  Bắt đầu hành trình đầu tư thông minh của bạn
                </Text>
              </View>

              {/* Form với Glass Morphism */}
              <View style={styles.form}>
                {/* General Error Message */}
                {errors.general ? (
                  <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>{errors.general}</Text>
                  </View>
                ) : null}

                {/* Success Message */}
                {successMessage ? (
                  <View style={styles.successContainer}>
                    <Text style={styles.successText}>{successMessage}</Text>
                  </View>
                ) : null}

                {/* Full Name Input */}
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>HỌ VÀ TÊN</Text>
                  <View style={[styles.inputWrapper, errors.fullName && styles.inputWrapperError]}>
                    <LinearGradient
                      colors={['rgba(34, 197, 94, 0.05)', 'rgba(16, 185, 129, 0.05)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.inputGradient}
                    >
                      <View style={styles.inputIcon}>
                        <Text style={styles.iconText}>👤</Text>
                      </View>
                      <TextInput
                        style={styles.input}
                        placeholder="Nguyễn Văn A"
                        placeholderTextColor="rgba(255, 255, 255, 0.3)"
                        value={fullName}
                        onChangeText={(text) => {
                          setFullName(text);
                          if (errors.fullName) {
                            setErrors(prev => ({ ...prev, fullName: '' }));
                          }
                        }}
                        autoCapitalize="words"
                      />
                    </LinearGradient>
                  </View>
                  {errors.fullName ? (
                    <Text style={styles.fieldErrorText}>{errors.fullName}</Text>
                  ) : null}
                </View>

                {/* Email Input */}
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>EMAIL</Text>
                  <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
                    <LinearGradient
                      colors={['rgba(34, 197, 94, 0.05)', 'rgba(16, 185, 129, 0.05)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.inputGradient}
                    >
                      <View style={styles.inputIcon}>
                        <Text style={styles.iconText}>✉️</Text>
                      </View>
                      <TextInput
                        style={styles.input}
                        placeholder="email@example.com"
                        placeholderTextColor="rgba(255, 255, 255, 0.3)"
                        value={email}
                        onChangeText={(text) => {
                          setEmail(text);
                          if (errors.email) {
                            setErrors(prev => ({ ...prev, email: '' }));
                          }
                        }}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                      />
                    </LinearGradient>
                  </View>
                  {errors.email ? (
                    <Text style={styles.fieldErrorText}>{errors.email}</Text>
                  ) : null}
                </View>

                {/* Phone Number Input */}
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>SỐ ĐIỆN THOẠI</Text>
                  <View style={[styles.inputWrapper, errors.phoneNumber && styles.inputWrapperError]}>
                    <LinearGradient
                      colors={['rgba(34, 197, 94, 0.05)', 'rgba(16, 185, 129, 0.05)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.inputGradient}
                    >
                      <View style={styles.inputIcon}>
                        <Text style={styles.iconText}>📱</Text>
                      </View>
                      <TextInput
                        style={styles.input}
                        placeholder="0901234567"
                        placeholderTextColor="rgba(255, 255, 255, 0.3)"
                        value={phoneNumber}
                        onChangeText={(text) => {
                          setPhoneNumber(text);
                          if (errors.phoneNumber) {
                            setErrors(prev => ({ ...prev, phoneNumber: '' }));
                          }
                        }}
                        keyboardType="phone-pad"
                        autoCapitalize="none"
                      />
                    </LinearGradient>
                  </View>
                  {errors.phoneNumber ? (
                    <Text style={styles.fieldErrorText}>{errors.phoneNumber}</Text>
                  ) : null}
                </View>

                {/* Password Input */}
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>MẬT KHẨU</Text>
                  <View style={[styles.inputWrapper, errors.password && styles.inputWrapperError]}>
                    <LinearGradient
                      colors={['rgba(34, 197, 94, 0.05)', 'rgba(16, 185, 129, 0.05)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.inputGradient}
                    >
                      <View style={styles.inputIcon}>
                        <Text style={styles.iconText}>🔒</Text>
                      </View>
                      <TextInput
                        style={styles.input}
                        placeholder="Tối thiểu 6 ký tự, bao gồm chữ hoa, thường và số"
                        placeholderTextColor="rgba(255, 255, 255, 0.3)"
                        value={password}
                        onChangeText={(text) => {
                          setPassword(text);
                          if (errors.password) {
                            setErrors(prev => ({ ...prev, password: '' }));
                          }
                        }}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                      />
                      <TouchableOpacity
                        style={styles.eyeIcon}
                        onPress={() => setShowPassword(!showPassword)}
                      >
                        <Text style={styles.eyeIconText}>
                          {showPassword ? '👁️' : '👁️‍🗨️'}
                        </Text>
                      </TouchableOpacity>
                    </LinearGradient>
                  </View>
                  {errors.password ? (
                    <Text style={styles.fieldErrorText}>{errors.password}</Text>
                  ) : null}
                </View>

                {/* Confirm Password Input */}
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>XÁC NHẬN MẬT KHẨU</Text>
                  <View style={[styles.inputWrapper, errors.confirmPassword && styles.inputWrapperError]}>
                    <LinearGradient
                      colors={['rgba(34, 197, 94, 0.05)', 'rgba(16, 185, 129, 0.05)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.inputGradient}
                    >
                      <View style={styles.inputIcon}>
                        <Text style={styles.iconText}>🔐</Text>
                      </View>
                      <TextInput
                        style={styles.input}
                        placeholder="Nhập lại mật khẩu"
                        placeholderTextColor="rgba(255, 255, 255, 0.3)"
                        value={confirmPassword}
                        onChangeText={(text) => {
                          setConfirmPassword(text);
                          if (errors.confirmPassword) {
                            setErrors(prev => ({ ...prev, confirmPassword: '' }));
                          }
                        }}
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
                      />
                      <TouchableOpacity
                        style={styles.eyeIcon}
                        onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        <Text style={styles.eyeIconText}>
                          {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
                        </Text>
                      </TouchableOpacity>
                    </LinearGradient>
                  </View>
                  {errors.confirmPassword ? (
                    <Text style={styles.fieldErrorText}>{errors.confirmPassword}</Text>
                  ) : null}
                </View>

                {/* Terms & Conditions */}
                <View style={styles.termsContainer}>
                  <TouchableOpacity onPress={() => setAgreeTerms(!agreeTerms)}>
                    <View
                      style={[
                        styles.checkbox,
                        agreeTerms && styles.checkboxChecked,
                      ]}
                    >
                      {agreeTerms && (
                        <LinearGradient
                          colors={[Primary[600], Primary[500]]}
                          style={styles.checkboxGradient}
                        >
                          <Text style={styles.checkmark}>✓</Text>
                        </LinearGradient>
                      )}
                    </View>
                  </TouchableOpacity>
                  <Text style={styles.termsText}>
                    Tôi đồng ý với{' '}
                    <Text style={styles.termsLink} onPress={() => openPolicy('terms')}>Điều khoản dịch vụ</Text>
                    {' và '}
                    <Text style={styles.termsLink} onPress={() => openPolicy('privacy')}>Chính sách bảo mật</Text>
                  </Text>
                </View>

                {/* Register Button với Gradient Animation */}
                <TouchableOpacity
                  style={styles.registerButton}
                  onPress={handleRegister}
                  disabled={isLoading || !agreeTerms}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={
                      agreeTerms
                        ? [Primary[600], '#14b8a6', Primary[500]]
                        : ['rgba(75, 85, 99, 0.5)', 'rgba(55, 65, 81, 0.5)']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.registerButtonGradient}
                  >
                    {isLoading ? (
                      <View style={styles.loadingContainer}>
                        <ActivityIndicator size="small" color="#fff" />
                      </View>
                    ) : (
                      <Text
                        style={[
                          styles.registerButtonText,
                          !agreeTerms && styles.registerButtonTextDisabled,
                        ]}
                      >
                        Tạo tài khoản
                      </Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>

    


              {/* Login Link */}
              <View style={styles.loginContainer}>
                <Text style={styles.loginText}>Đã có tài khoản? </Text>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                  <MaskedView
                    maskElement={
                      <Text style={[styles.loginLink, { backgroundColor: 'transparent' }]}>
                        Đăng nhập ngay
                      </Text>
                    }
                  >
                    <LinearGradient
                      colors={[Primary[400], Primary[500]]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    >
                      <Text style={[styles.loginLink, { opacity: 0 }]}>
                        Đăng nhập ngay
                      </Text>
                    </LinearGradient>
                  </MaskedView>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>

      {/* Policy Modal */}
      <Modal
        visible={policyModalVisible}
        transparent={false}
        animationType="slide"
        onRequestClose={() => setPolicyModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <StatusBar barStyle="light-content" backgroundColor={darkColors.statusBarBg} />
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Chính sách &amp; Điều khoản</Text>
            <TouchableOpacity onPress={() => setPolicyModalVisible(false)} style={styles.modalCloseBtn}>
              <Text style={styles.modalCloseText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Tabs */}
          <View style={styles.policyTabs}>
            <TouchableOpacity
              style={[styles.policyTab, policyTab === 'privacy' && styles.policyTabActive]}
              onPress={() => setPolicyTab('privacy')}
            >
              <Text style={[styles.policyTabText, policyTab === 'privacy' && styles.policyTabTextActive]}>
                Quyền riêng tư
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.policyTab, policyTab === 'terms' && styles.policyTabActive]}
              onPress={() => setPolicyTab('terms')}
            >
              <Text style={[styles.policyTabText, policyTab === 'terms' && styles.policyTabTextActive]}>
                Điều khoản
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.policyTab, policyTab === 'security' && styles.policyTabActive]}
              onPress={() => setPolicyTab('security')}
            >
              <Text style={[styles.policyTabText, policyTab === 'security' && styles.policyTabTextActive]}>
                Bảo mật
              </Text>
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView style={styles.policyScrollView} contentContainerStyle={styles.policyContent} showsVerticalScrollIndicator={false}>
            {policyTab === 'privacy' && (
              <View>
                <Text style={styles.policyUpdated}>Cập nhật lần cuối: 01/04/2026</Text>
                <Text style={styles.policyBody}>Ứng dụng KF Stock cam kết bảo vệ quyền riêng tư và dữ liệu cá nhân của người dùng theo quy định pháp luật Việt Nam và chính sách của Google Play. Khi sử dụng ứng dụng, bạn đồng ý với các điều khoản trong Chính sách này.</Text>
                <Text style={styles.policySectionTitle}>1. Thông tin chúng tôi thu thập</Text>
                <Text style={styles.policySectionSubTitle}>1.1. Thông tin cá nhân</Text>
                <Text style={styles.policyBullet}>• Email (khi đăng ký hoặc liên hệ hỗ trợ)</Text>
                <Text style={styles.policySectionSubTitle}>1.2. Dữ liệu thiết bị</Text>
                <Text style={styles.policyBullet}>• Địa chỉ IP</Text>
                <Text style={styles.policyBullet}>• Loại thiết bị, hệ điều hành</Text>
                <Text style={styles.policyBullet}>• ID thiết bị (nếu có)</Text>
                <Text style={styles.policySectionSubTitle}>1.3. Dữ liệu sử dụng</Text>
                <Text style={styles.policyBullet}>• Lịch sử sử dụng ứng dụng</Text>
                <Text style={styles.policyBullet}>• Hành vi tương tác (xem mã cổ phiếu, danh mục theo dõi)</Text>
                <Text style={styles.policySectionTitle}>2. Mục đích sử dụng dữ liệu</Text>
                <Text style={styles.policyBullet}>• Cung cấp và vận hành dịch vụ</Text>
                <Text style={styles.policyBullet}>• Cải thiện trải nghiệm người dùng</Text>
                <Text style={styles.policyBullet}>• Phân tích hiệu năng và lỗi hệ thống</Text>
                <Text style={styles.policyBullet}>• Gửi thông báo quan trọng liên quan đến dịch vụ</Text>
                <Text style={styles.policySectionTitle}>3. Chia sẻ dữ liệu</Text>
                <Text style={styles.policyBody}>Chúng tôi không bán dữ liệu cá nhân của người dùng. Dữ liệu có thể được chia sẻ với:</Text>
                <Text style={styles.policyBullet}>• Nhà cung cấp dịch vụ (ví dụ: Firebase, hệ thống phân tích)</Text>
                <Text style={styles.policyBullet}>• Cơ quan nhà nước có thẩm quyền khi có yêu cầu pháp lý</Text>
                <Text style={styles.policySectionTitle}>4. Lưu trữ và bảo mật dữ liệu</Text>
                <Text style={styles.policyBullet}>• Dữ liệu được lưu trữ trên hệ thống bảo mật cao</Text>
                <Text style={styles.policyBullet}>• Áp dụng mã hóa trong quá trình truyền tải (HTTPS)</Text>
                <Text style={styles.policyBullet}>• Giới hạn quyền truy cập nội bộ</Text>
                <Text style={styles.policySectionTitle}>5. Quyền của người dùng</Text>
                <Text style={styles.policyBody}>Bạn có quyền:</Text>
                <Text style={styles.policyBullet}>• Yêu cầu truy cập, chỉnh sửa hoặc xóa dữ liệu</Text>
                <Text style={styles.policyBullet}>• Rút lại sự đồng ý xử lý dữ liệu</Text>
                <Text style={styles.policyBullet}>• Liên hệ để được hỗ trợ về quyền riêng tư</Text>
                <Text style={styles.policySectionTitle}>6. Trẻ em</Text>
                <Text style={styles.policyBody}>Ứng dụng không hướng đến người dùng dưới 16 tuổi. Chúng tôi không cố ý thu thập dữ liệu từ trẻ em.</Text>
                <Text style={styles.policySectionTitle}>7. Thay đổi chính sách</Text>
                <Text style={styles.policyBody}>Chính sách này có thể được cập nhật theo thời gian. Mọi thay đổi sẽ được công bố trên website hoặc trong ứng dụng.</Text>
                <Text style={styles.policySectionTitle}>8. Thông tin liên hệ</Text>
                <Text style={styles.policyBody}>Email: greendragon.trading.team@gmail.com</Text>
                <Text style={styles.policyBody}>Website: https://kafi-stock.vercel.app</Text>
              </View>
            )}
            {policyTab === 'terms' && (
              <View>
                <Text style={styles.policyUpdated}>Cập nhật lần cuối: 01/04/2026</Text>
                <Text style={styles.policyBody}>Khi sử dụng ứng dụng KF Stock, bạn đồng ý tuân thủ các điều khoản dưới đây.</Text>
                <Text style={styles.policySectionTitle}>1. Mô tả dịch vụ</Text>
                <Text style={styles.policyBody}>KF Stock là ứng dụng cung cấp thông tin thị trường chứng khoán, dữ liệu tham khảo và công cụ hỗ trợ phân tích.</Text>
                <Text style={styles.policySectionTitle}>2. Tuyên bố miễn trừ trách nhiệm</Text>
                <Text style={styles.policyBullet}>• Thông tin trong ứng dụng chỉ mang tính chất tham khảo</Text>
                <Text style={styles.policyBullet}>• Không được xem là lời khuyên đầu tư</Text>
                <Text style={styles.policyBullet}>• Người dùng tự chịu trách nhiệm cho mọi quyết định tài chính</Text>
                <Text style={styles.policySectionTitle}>3. Nghĩa vụ người dùng</Text>
                <Text style={styles.policyBody}>Người dùng cam kết:</Text>
                <Text style={styles.policyBullet}>• Không sử dụng ứng dụng cho mục đích vi phạm pháp luật</Text>
                <Text style={styles.policyBullet}>• Không can thiệp, phá hoại hệ thống</Text>
                <Text style={styles.policyBullet}>• Không thu thập dữ liệu trái phép từ ứng dụng</Text>
                <Text style={styles.policySectionTitle}>4. Quyền của chúng tôi</Text>
                <Text style={styles.policyBullet}>• Tạm ngừng hoặc chấm dứt tài khoản vi phạm</Text>
                <Text style={styles.policyBullet}>• Thay đổi nội dung, tính năng mà không cần báo trước</Text>
                <Text style={styles.policyBullet}>• Ngừng cung cấp dịch vụ trong trường hợp cần thiết</Text>
                <Text style={styles.policySectionTitle}>5. Sở hữu trí tuệ</Text>
                <Text style={styles.policyBody}>Toàn bộ nội dung, dữ liệu, giao diện thuộc quyền sở hữu của KF Stock hoặc đối tác và được bảo vệ theo pháp luật.</Text>
                <Text style={styles.policySectionTitle}>6. Giới hạn trách nhiệm</Text>
                <Text style={styles.policyBullet}>• Thiệt hại tài chính phát sinh từ việc sử dụng thông tin</Text>
                <Text style={styles.policyBullet}>• Gián đoạn dịch vụ ngoài tầm kiểm soát</Text>
                <Text style={styles.policyBullet}>• Lỗi từ bên thứ ba</Text>
                <Text style={styles.policySectionTitle}>7. Luật áp dụng</Text>
                <Text style={styles.policyBody}>Điều khoản này được điều chỉnh theo pháp luật Việt Nam.</Text>
                <Text style={styles.policySectionTitle}>8. Liên hệ</Text>
                <Text style={styles.policyBody}>Email: greendragon.trading.team@gmail.com</Text>
                <Text style={styles.policyBody}>Website: https://kafi-stock.vercel.app</Text>
              </View>
            )}
            {policyTab === 'security' && (
              <View>
                <Text style={styles.policyBody}>KF Stock áp dụng các biện pháp kỹ thuật và tổ chức để bảo vệ dữ liệu:</Text>
                <Text style={styles.policySectionTitle}>1. Bảo mật truyền tải</Text>
                <Text style={styles.policyBullet}>• Sử dụng HTTPS để mã hóa dữ liệu</Text>
                <Text style={styles.policySectionTitle}>2. Kiểm soát truy cập</Text>
                <Text style={styles.policyBullet}>• Phân quyền nội bộ nghiêm ngặt</Text>
                <Text style={styles.policyBullet}>• Giới hạn truy cập dữ liệu nhạy cảm</Text>
                <Text style={styles.policySectionTitle}>3. Giám sát hệ thống</Text>
                <Text style={styles.policyBullet}>• Theo dõi và phát hiện truy cập bất thường</Text>
                <Text style={styles.policyBullet}>• Ghi log hệ thống</Text>
                <Text style={styles.policySectionTitle}>4. Xử lý sự cố</Text>
                <Text style={styles.policyBullet}>• Phát hiện và khắc phục nhanh chóng</Text>
                <Text style={styles.policyBullet}>• Thông báo cho người dùng nếu có rủi ro nghiêm trọng</Text>
                <Text style={styles.policySectionTitle}>5. Cập nhật bảo mật</Text>
                <Text style={styles.policyBullet}>• Thường xuyên cập nhật hệ thống và vá lỗi</Text>
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.modalAgreeBtn}
              onPress={() => {
                setAgreeTerms(true);
                setPolicyModalVisible(false);
              }}
            >
              <LinearGradient
                colors={[Primary[600], Primary[500]]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.modalAgreeBtnGradient}
              >
                <Text style={styles.modalAgreeBtnText}>Đồng ý &amp; Đóng</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: darkColors.bgScreen,
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    flex: 1,
    zIndex: 10,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing[6],
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 40,
  },
  header: {
    marginTop: Spacing[4],
    marginBottom: Spacing[8],
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: Neutral.white,
    marginBottom: Spacing[2],
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(156, 163, 175, 1)',
    lineHeight: 20,
  },
  form: {
    marginBottom: Spacing[8],
  },
  inputContainer: {
    marginBottom: Spacing[5],
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(16, 185, 129, 0.8)',
    marginBottom: Spacing[2],
    letterSpacing: 1.5,
  },
  inputWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  inputGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    height: 56,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  inputIcon: {
    marginRight: Spacing[3],
    width: 20,
    alignItems: 'center',
  },
  iconText: {
    fontSize: 18,
    opacity: 0.6,
  },
  input: {
    flex: 1,
    color: Neutral.white,
    fontSize: 14,
    height: '100%',
  },
  eyeIcon: {
    padding: Spacing[2],
    width: 40,
    alignItems: 'center',
  },
  eyeIconText: {
    fontSize: 18,
    opacity: 0.6,
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: Spacing[2],
    marginBottom: Spacing[6],
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'rgba(75, 85, 99, 1)',
    backgroundColor: 'transparent',
    marginRight: Spacing[3],
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    borderColor: Primary[500],
  },
  checkboxGradient: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmark: {
    color: Neutral.white,
    fontSize: 12,
    fontWeight: '700',
  },
  termsText: {
    flex: 1,
    fontSize: 12,
    color: 'rgba(156, 163, 175, 1)',
    lineHeight: 18,
  },
  termsLink: {
    color: Primary[400],
    fontWeight: '600',
  },
  registerButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: Primary[900],
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  registerButtonGradient: {
    paddingVertical: Spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderTopColor: Neutral.white,
  },
  registerButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Neutral.white,
    letterSpacing: 0.5,
  },
  registerButtonTextDisabled: {
    opacity: 0.5,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing[8],
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  dividerText: {
    fontSize: 10,
    color: 'rgba(107, 114, 128, 1)',
    marginHorizontal: Spacing[4],
    fontWeight: '600',
    letterSpacing: 2,
  },
  socialContainer: {
    flexDirection: 'row',
    gap: Spacing[4],
    marginBottom: Spacing[8],
  },
  socialButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  socialButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing[4],
    height: 56,
  },
  googleIconContainer: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Neutral.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing[2],
  },
  googleG: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4285F4',
  },
  facebookIcon: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1877F2',
    marginRight: Spacing[2],
  },
  socialText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(229, 231, 235, 1)',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: Spacing[8],
  },
  loginText: {
    fontSize: 14,
    color: 'rgba(107, 114, 128, 1)',
  },
  loginLink: {
    fontSize: 14,
    fontWeight: '700',
  },
  errorContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 12,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  errorText: {
    color: Semantic.danger,
    fontSize: 13,
    textAlign: 'center',
  },
  successContainer: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
    borderRadius: 12,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  successText: {
    color: Primary[400],
    fontSize: 13,
    textAlign: 'center',
  },
  inputWrapperError: {
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  fieldErrorText: {
    color: Semantic.danger,
    fontSize: 12,
    marginTop: Spacing[1],
    marginLeft: Spacing[2],
  },
  // Policy Modal
  modalContainer: {
    flex: 1,
    backgroundColor: darkColors.bgScreen,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[6],
    paddingTop: Platform.OS === 'ios' ? 56 : 36,
    paddingBottom: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Neutral.white,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    color: 'rgba(156,163,175,1)',
    fontSize: 14,
    fontWeight: '700',
  },
  policyTabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  policyTab: {
    flex: 1,
    paddingVertical: Spacing[3],
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  policyTabActive: {
    borderBottomColor: Primary[500],
  },
  policyTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(107,114,128,1)',
  },
  policyTabTextActive: {
    color: Primary[400],
  },
  policyScrollView: {
    flex: 1,
  },
  policyContent: {
    paddingHorizontal: Spacing[6],
    paddingVertical: Spacing[5],
    paddingBottom: Spacing[10],
  },
  policyUpdated: {
    fontSize: 11,
    color: 'rgba(107,114,128,1)',
    marginBottom: Spacing[4],
    fontStyle: 'italic',
  },
  policySectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Primary[400],
    marginTop: Spacing[5],
    marginBottom: Spacing[2],
  },
  policySectionSubTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(209,213,219,1)',
    marginTop: Spacing[3],
    marginBottom: Spacing[1],
  },
  policyBody: {
    fontSize: 13,
    color: 'rgba(156,163,175,1)',
    lineHeight: 20,
    marginBottom: Spacing[2],
  },
  policyBullet: {
    fontSize: 13,
    color: 'rgba(156,163,175,1)',
    lineHeight: 20,
    marginLeft: Spacing[2],
    marginBottom: Spacing[1],
  },
  modalFooter: {
    paddingHorizontal: Spacing[6],
    paddingVertical: Spacing[4],
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    paddingBottom: Platform.OS === 'ios' ? 30 : Spacing[4],
  },
  modalAgreeBtn: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  modalAgreeBtnGradient: {
    paddingVertical: Spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalAgreeBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: Neutral.white,
  },
});
