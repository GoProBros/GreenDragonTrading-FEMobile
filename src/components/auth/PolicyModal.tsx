/**
 * PolicyModal — Full-screen 3-tab modal for Privacy, Terms, and Security policy text.
 *
 * The screen owns `visible`, `tab`, and the `onAgree` action. Content is static.
 */

import React, { useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Neutral, Primary, Spacing, darkColors } from '@/constants';

export type PolicyTab = 'privacy' | 'terms' | 'security';

interface PolicyModalProps {
  visible: boolean;
  initialTab?: PolicyTab;
  onClose: () => void;
  onAgree: () => void;
}

export const PolicyModal: React.FC<PolicyModalProps> = ({
  visible,
  initialTab = 'privacy',
  onClose,
  onAgree,
}) => {
  const [tab, setTab] = useState<PolicyTab>(initialTab);

  // Reset tab to requested one whenever modal becomes visible.
  React.useEffect(() => {
    if (visible) setTab(initialTab);
  }, [visible, initialTab]);

  return (
    <Modal visible={visible} transparent={false} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={darkColors.statusBarBg} />

        <View style={styles.header}>
          <Text style={styles.title}>Chính sách &amp; Điều khoản</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabs}>
          <PolicyTabButton label="Quyền riêng tư" active={tab === 'privacy'} onPress={() => setTab('privacy')} />
          <PolicyTabButton label="Điều khoản" active={tab === 'terms'} onPress={() => setTab('terms')} />
          <PolicyTabButton label="Bảo mật" active={tab === 'security'} onPress={() => setTab('security')} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {tab === 'privacy' && <PrivacyContent />}
          {tab === 'terms' && <TermsContent />}
          {tab === 'security' && <SecurityContent />}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.agreeBtn} onPress={onAgree}>
            <LinearGradient
              colors={[Primary[600], Primary[500]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.agreeBtnGradient}
            >
              <Text style={styles.agreeBtnText}>Đồng ý &amp; Đóng</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const PolicyTabButton: React.FC<{ label: string; active: boolean; onPress: () => void }> = ({
  label,
  active,
  onPress,
}) => (
  <TouchableOpacity style={[styles.tab, active && styles.tabActive]} onPress={onPress}>
    <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
  </TouchableOpacity>
);

const PrivacyContent: React.FC = () => (
  <View>
    <Text style={styles.updated}>Cập nhật lần cuối: 01/04/2026</Text>
    <Text style={styles.body}>
      Ứng dụng KF Stock cam kết bảo vệ quyền riêng tư và dữ liệu cá nhân của người dùng theo quy định pháp luật Việt Nam và chính sách của Google Play. Khi sử dụng ứng dụng, bạn đồng ý với các điều khoản trong Chính sách này.
    </Text>
    <Text style={styles.sectionTitle}>1. Thông tin chúng tôi thu thập</Text>
    <Text style={styles.sectionSubTitle}>1.1. Thông tin cá nhân</Text>
    <Text style={styles.bullet}>• Email (khi đăng ký hoặc liên hệ hỗ trợ)</Text>
    <Text style={styles.sectionSubTitle}>1.2. Dữ liệu thiết bị</Text>
    <Text style={styles.bullet}>• Địa chỉ IP</Text>
    <Text style={styles.bullet}>• Loại thiết bị, hệ điều hành</Text>
    <Text style={styles.bullet}>• ID thiết bị (nếu có)</Text>
    <Text style={styles.sectionSubTitle}>1.3. Dữ liệu sử dụng</Text>
    <Text style={styles.bullet}>• Lịch sử sử dụng ứng dụng</Text>
    <Text style={styles.bullet}>• Hành vi tương tác (xem mã cổ phiếu, danh mục theo dõi)</Text>
    <Text style={styles.sectionTitle}>2. Mục đích sử dụng dữ liệu</Text>
    <Text style={styles.bullet}>• Cung cấp và vận hành dịch vụ</Text>
    <Text style={styles.bullet}>• Cải thiện trải nghiệm người dùng</Text>
    <Text style={styles.bullet}>• Phân tích hiệu năng và lỗi hệ thống</Text>
    <Text style={styles.bullet}>• Gửi thông báo quan trọng liên quan đến dịch vụ</Text>
    <Text style={styles.sectionTitle}>3. Chia sẻ dữ liệu</Text>
    <Text style={styles.body}>Chúng tôi không bán dữ liệu cá nhân của người dùng. Dữ liệu có thể được chia sẻ với:</Text>
    <Text style={styles.bullet}>• Nhà cung cấp dịch vụ (ví dụ: Firebase, hệ thống phân tích)</Text>
    <Text style={styles.bullet}>• Cơ quan nhà nước có thẩm quyền khi có yêu cầu pháp lý</Text>
    <Text style={styles.sectionTitle}>4. Lưu trữ và bảo mật dữ liệu</Text>
    <Text style={styles.bullet}>• Dữ liệu được lưu trữ trên hệ thống bảo mật cao</Text>
    <Text style={styles.bullet}>• Áp dụng mã hóa trong quá trình truyền tải (HTTPS)</Text>
    <Text style={styles.bullet}>• Giới hạn quyền truy cập nội bộ</Text>
    <Text style={styles.sectionTitle}>5. Quyền của người dùng</Text>
    <Text style={styles.body}>Bạn có quyền:</Text>
    <Text style={styles.bullet}>• Yêu cầu truy cập, chỉnh sửa hoặc xóa dữ liệu</Text>
    <Text style={styles.bullet}>• Rút lại sự đồng ý xử lý dữ liệu</Text>
    <Text style={styles.bullet}>• Liên hệ để được hỗ trợ về quyền riêng tư</Text>
    <Text style={styles.sectionTitle}>6. Trẻ em</Text>
    <Text style={styles.body}>Ứng dụng không hướng đến người dùng dưới 16 tuổi. Chúng tôi không cố ý thu thập dữ liệu từ trẻ em.</Text>
    <Text style={styles.sectionTitle}>7. Thay đổi chính sách</Text>
    <Text style={styles.body}>Chính sách này có thể được cập nhật theo thời gian. Mọi thay đổi sẽ được công bố trên website hoặc trong ứng dụng.</Text>
    <Text style={styles.sectionTitle}>8. Thông tin liên hệ</Text>
    <Text style={styles.body}>Email: greendragon.trading.team@gmail.com</Text>
    <Text style={styles.body}>Website: https://kafi-stock.vercel.app</Text>
  </View>
);

const TermsContent: React.FC = () => (
  <View>
    <Text style={styles.updated}>Cập nhật lần cuối: 01/04/2026</Text>
    <Text style={styles.body}>Khi sử dụng ứng dụng KF Stock, bạn đồng ý tuân thủ các điều khoản dưới đây.</Text>
    <Text style={styles.sectionTitle}>1. Mô tả dịch vụ</Text>
    <Text style={styles.body}>KF Stock là ứng dụng cung cấp thông tin thị trường chứng khoán, dữ liệu tham khảo và công cụ hỗ trợ phân tích.</Text>
    <Text style={styles.sectionTitle}>2. Tuyên bố miễn trừ trách nhiệm</Text>
    <Text style={styles.bullet}>• Thông tin trong ứng dụng chỉ mang tính chất tham khảo</Text>
    <Text style={styles.bullet}>• Không được xem là lời khuyên đầu tư</Text>
    <Text style={styles.bullet}>• Người dùng tự chịu trách nhiệm cho mọi quyết định tài chính</Text>
    <Text style={styles.sectionTitle}>3. Nghĩa vụ người dùng</Text>
    <Text style={styles.body}>Người dùng cam kết:</Text>
    <Text style={styles.bullet}>• Không sử dụng ứng dụng cho mục đích vi phạm pháp luật</Text>
    <Text style={styles.bullet}>• Không can thiệp, phá hoại hệ thống</Text>
    <Text style={styles.bullet}>• Không thu thập dữ liệu trái phép từ ứng dụng</Text>
    <Text style={styles.sectionTitle}>4. Quyền của chúng tôi</Text>
    <Text style={styles.bullet}>• Tạm ngừng hoặc chấm dứt tài khoản vi phạm</Text>
    <Text style={styles.bullet}>• Thay đổi nội dung, tính năng mà không cần báo trước</Text>
    <Text style={styles.bullet}>• Ngừng cung cấp dịch vụ trong trường hợp cần thiết</Text>
    <Text style={styles.sectionTitle}>5. Sở hữu trí tuệ</Text>
    <Text style={styles.body}>Toàn bộ nội dung, dữ liệu, giao diện thuộc quyền sở hữu của KF Stock hoặc đối tác và được bảo vệ theo pháp luật.</Text>
    <Text style={styles.sectionTitle}>6. Giới hạn trách nhiệm</Text>
    <Text style={styles.bullet}>• Thiệt hại tài chính phát sinh từ việc sử dụng thông tin</Text>
    <Text style={styles.bullet}>• Gián đoạn dịch vụ ngoài tầm kiểm soát</Text>
    <Text style={styles.bullet}>• Lỗi từ bên thứ ba</Text>
    <Text style={styles.sectionTitle}>7. Luật áp dụng</Text>
    <Text style={styles.body}>Điều khoản này được điều chỉnh theo pháp luật Việt Nam.</Text>
    <Text style={styles.sectionTitle}>8. Liên hệ</Text>
    <Text style={styles.body}>Email: greendragon.trading.team@gmail.com</Text>
    <Text style={styles.body}>Website: https://kafi-stock.vercel.app</Text>
  </View>
);

const SecurityContent: React.FC = () => (
  <View>
    <Text style={styles.body}>KF Stock áp dụng các biện pháp kỹ thuật và tổ chức để bảo vệ dữ liệu:</Text>
    <Text style={styles.sectionTitle}>1. Bảo mật truyền tải</Text>
    <Text style={styles.bullet}>• Sử dụng HTTPS để mã hóa dữ liệu</Text>
    <Text style={styles.sectionTitle}>2. Kiểm soát truy cập</Text>
    <Text style={styles.bullet}>• Phân quyền nội bộ nghiêm ngặt</Text>
    <Text style={styles.bullet}>• Giới hạn truy cập dữ liệu nhạy cảm</Text>
    <Text style={styles.sectionTitle}>3. Giám sát hệ thống</Text>
    <Text style={styles.bullet}>• Theo dõi và phát hiện truy cập bất thường</Text>
    <Text style={styles.bullet}>• Ghi log hệ thống</Text>
    <Text style={styles.sectionTitle}>4. Xử lý sự cố</Text>
    <Text style={styles.bullet}>• Phát hiện và khắc phục nhanh chóng</Text>
    <Text style={styles.bullet}>• Thông báo cho người dùng nếu có rủi ro nghiêm trọng</Text>
    <Text style={styles.sectionTitle}>5. Cập nhật bảo mật</Text>
    <Text style={styles.bullet}>• Thường xuyên cập nhật hệ thống và vá lỗi</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: darkColors.bgScreen,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[6],
    paddingTop: Platform.OS === 'ios' ? 56 : 36,
    paddingBottom: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Neutral.white,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: 'rgba(156,163,175,1)',
    fontSize: 14,
    fontWeight: '700',
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing[3],
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: Primary[500],
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(107,114,128,1)',
  },
  tabTextActive: {
    color: Primary[400],
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing[6],
    paddingVertical: Spacing[5],
    paddingBottom: Spacing[10],
  },
  updated: {
    fontSize: 11,
    color: 'rgba(107,114,128,1)',
    marginBottom: Spacing[4],
    fontStyle: 'italic',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Primary[400],
    marginTop: Spacing[5],
    marginBottom: Spacing[2],
  },
  sectionSubTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(209,213,219,1)',
    marginTop: Spacing[3],
    marginBottom: Spacing[1],
  },
  body: {
    fontSize: 13,
    color: 'rgba(156,163,175,1)',
    lineHeight: 20,
    marginBottom: Spacing[2],
  },
  bullet: {
    fontSize: 13,
    color: 'rgba(156,163,175,1)',
    lineHeight: 20,
    marginBottom: Spacing[2],
  },
  footer: {
    paddingHorizontal: Spacing[6],
    paddingBottom: Platform.OS === 'ios' ? 32 : Spacing[5],
    paddingTop: Spacing[3],
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  agreeBtn: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  agreeBtnGradient: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agreeBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: Neutral.white,
  },
});
